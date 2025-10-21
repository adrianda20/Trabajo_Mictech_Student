const Complaint = require('../models/complaint');
const User = require('../models/user'); // Para poblar la información del usuario en las denuncias

// Crear una nueva denuncia
// POST /api/complaints
// Private (solo usuarios registrados pueden crear denuncias)
const createComplaint = async (req, res) => {
    const { title, description, isAnonymous } = req.body;

    try {
        const newComplaint = new Complaint({
            user: req.user._id, // Si es anónimo, user es null
            title,
            description,
            isAnonymous
            // attachments: [], // Manejo de adjuntos más complejo, se podría añadir después
            // comments: []
        });

        const createdComplaint = await newComplaint.save();
        res.status(201).json(createdComplaint);
    } catch (error) {
        res.status(500).json({ message: 'Error al crear la denuncia', error: error.message });
    }
};

// btener todas las denuncias (con filtros para admins/instituciones)
// GET /api/complaints
// Private (admins/instituciones pueden ver todas, víctimas solo las suyas)
const getComplaints = async (req, res) => {
    try {
        let complaints;
        // Si el usuario es 'victim', solo ve sus propias denuncias (no anónimas)
        if (req.user.role === 'victim') {
            // Trae TODAS las denuncias del usuario (anónimas o no)
complaints = await Complaint.find({ user: req.user._id }).populate('user', 'username email');
        } else if (req.user.role === 'admin' || req.user.role === 'institution') {
            // Admins/Instituciones pueden ver todas las denuncias
            // Implementar filtros y búsqueda aquí (ej. req.query.status, req.query.search)
            const { status, assignedTo, search } = req.query;
            let query = {};

            if (status) {
                query.status = status;
            }
            if (assignedTo) {
                query.assignedTo = assignedTo;
            }
            if (search) {
                query.title = { $regex: search, $options: 'i' }; // Búsqueda insensible a mayúsculas
            }

            complaints = await Complaint.find(query)
                .populate('user', 'username email') // Muestra información del usuario, si no es anónimo
                .sort({ createdAt: -1 }); // Ordenar por fecha de creación descendente
        } else {
            return res.status(403).json({ message: 'No autorizado para ver denuncias' });
        }
        res.json(complaints);
    } catch (error) {
        res.status(500).json({ message: 'Error al obtener las denuncias', error: error.message });
    }
};

// @desc    Obtener una denuncia por ID
// @route   GET /api/complaints/:id
// @access  Private
const getComplaintById = async (req, res) => {
    try {
        const complaint = await Complaint.findById(req.params.id)
            .populate('user', 'username email')
            .populate('comments.user', 'username'); // Para ver quién hizo el comentario

        if (!complaint) {
            return res.status(404).json({ message: 'Denuncia no encontrada' });
        }

        // el usuario solo puede ver sus propias denuncias o si es admin/institution
        if (req.user.role === 'victim' && complaint.user && complaint.user._id.toString() !== req.user._id.toString() && !complaint.isAnonymous) {
            return res.status(403).json({ message: 'No autorizado para ver esta denuncia' });
        }
        // Si la denuncia es anónima, cualquier admin/institution puede verla
        // Si es una víctima, solo puede verla si es suya o es anónima y no está asociada a otro user.
        
        

        res.json(complaint);
    } catch (error) {
        // Mongoose puede lanzar un error de tipo "CastError" si el ID no es válido
        if (error.kind === 'ObjectId') {
            return res.status(404).json({ message: 'Denuncia no encontrada' });
        }
        res.status(500).json({ message: 'Error al obtener la denuncia', error: error.message });
    }
};

// @desc    Actualizar el estado o detalles de una denuncia
// @route   PUT /api/complaints/:id
// @access  Private (admins/instituciones pueden actualizar estado, víctima puede editar descripción si está en "Por hacer")
const updateComplaint = async (req, res) => {
    const { title, description, status, assignedTo } = req.body;

    try {
        let complaint = await Complaint.findById(req.params.id);

        if (!complaint) {
            return res.status(404).json({ message: 'Denuncia no encontrada' });
        }

        // Lógica de autorización para actualizar
        if (req.user.role === 'admin' || req.user.role === 'institution') {
            // Admins/Instituciones pueden actualizar cualquier campo
            complaint.title = title || complaint.title;
            complaint.description = description || complaint.description;
            complaint.status = status || complaint.status;
            complaint.assignedTo = assignedTo || complaint.assignedTo;
        } else if (req.user.role === 'victim') {
            // Una víctima solo puede actualizar su propia denuncia y si está en estado "Por hacer"
            if (!complaint.user || complaint.user.toString() !== req.user._id.toString()) {
                return res.status(403).json({ message: 'No autorizado para actualizar esta denuncia' });
            }
            if (complaint.status !== 'Por hacer') {
                return res.status(403).json({ message: 'Solo puedes editar denuncias en estado "Por hacer"' });
            }
            complaint.title = title || complaint.title;
            complaint.description = description || complaint.description;
            // No permitir a la víctima cambiar el estado
        } else {
            return res.status(403).json({ message: 'No autorizado para actualizar esta denuncia' });
        }

        complaint.updatedAt = Date.now(); // Actualizar la fecha de modificación
        const updatedComplaint = await complaint.save();
        res.json(updatedComplaint);

    } catch (error) {
        if (error.kind === 'ObjectId') {
            return res.status(404).json({ message: 'Denuncia no encontrada' });
        }
        res.status(500).json({ message: 'Error al actualizar la denuncia', error: error.message });
    }
};

// @desc    Eliminar una denuncia
// @route   DELETE /api/complaints/:id
// @access  Private (solo admins o la víctima si cumple ciertas condiciones)
const deleteComplaint = async (req, res) => {
    try {
        const complaint = await Complaint.findById(req.params.id);

        if (!complaint) {
            return res.status(404).json({ message: 'Denuncia no encontrada' });
        }

        // Lógica de autorización para eliminar
        if (req.user.role === 'admin') {
            // Admins pueden eliminar cualquier denuncia
            await Complaint.deleteOne({ _id: req.params.id });
            res.json({ message: 'Denuncia eliminada correctamente' });
        } else if (req.user.role === 'victim' && complaint.user && complaint.user.toString() === req.user._id.toString()) {
            // La víctima solo puede eliminar sus propias denuncias, y tal vez solo si están en "Por hacer"
            if (complaint.status !== 'Por hacer') {
                return res.status(403).json({ message: 'Solo puedes eliminar denuncias en estado "Por hacer"' });
            }
            await Complaint.deleteOne({ _id: req.params.id });
            res.json({ message: 'Tu denuncia ha sido eliminada correctamente' });
        } else {
            return res.status(403).json({ message: 'No autorizado para eliminar esta denuncia' });
        }
    } catch (error) {
        if (error.kind === 'ObjectId') {
            return res.status(404).json({ message: 'Denuncia no encontrada' });
        }
        res.status(500).json({ message: 'Error al eliminar la denuncia', error: error.message });
    }
};

// @desc    Añadir un comentario a una denuncia
// @route   POST /api/complaints/:id/comments
// @access  Private
const addCommentToComplaint = async (req, res) => {
    const { text } = req.body;

    if (!text) {
        return res.status(400).json({ message: 'El texto del comentario no puede estar vacío' });
    }

    try {
        const complaint = await Complaint.findById(req.params.id);

        if (!complaint) {
            return res.status(404).json({ message: 'Denuncia no encontrada' });
        }

        // Lógica para permitir comentarios: todos los usuarios involucrados pueden comentar
        if (req.user.role === 'victim' && complaint.user && complaint.user._id.toString() !== req.user._id.toString()) {
             // Si la denuncia no es del usuario (víctima), y no es anónima, no puede comentar
            return res.status(403).json({ message: 'No autorizado para comentar en esta denuncia' });
        }
        // Admins/Instituciones pueden comentar en cualquier denuncia.
        // La víctima dueña de la denuncia puede comentar.
        // Si la denuncia es anónima, solo admins/instituciones deberían poder comentar.
        if (complaint.isAnonymous && req.user.role === 'victim') {
             return res.status(403).json({ message: 'No autorizado para comentar en denuncias anónimas.' });
        }


        const newComment = {
            user: req.user._id,
            text,
            createdAt: Date.now()
        };

        complaint.comments.push(newComment);
        await complaint.save();

        // Puedes poblar el usuario para devolver la información completa del comentario
        const updatedComplaint = await Complaint.findById(req.params.id)
            .populate('user', 'username email')
            .populate('comments.user', 'username');

        res.status(201).json(updatedComplaint.comments[updatedComplaint.comments.length - 1]); // Devuelve el último comentario añadido

    } catch (error) {
        if (error.kind === 'ObjectId') {
            return res.status(404).json({ message: 'Denuncia no encontrada' });
        }
        res.status(500).json({ message: 'Error al añadir comentario', error: error.message });
    }
};


module.exports = {
    createComplaint,
    getComplaints,
    getComplaintById,
    updateComplaint,
    deleteComplaint,
    addCommentToComplaint
};