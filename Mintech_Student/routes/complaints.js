const express = require('express');
const router = express.Router();
const {
    createComplaint,
    getComplaints,
    getComplaintById,
    updateComplaint,
    deleteComplaint,
    addCommentToComplaint
} = require('../controllers/complaintController');
const { protect, authorizeRoles } = require('../middleware/auth');

// Rutas para el CRUD de denuncias
router.route('/')
    .post(protect, createComplaint) // Crear denuncia (cualquier usuario autenticado)
    .get(protect, getComplaints);  // Obtener denuncias (con lógica de rol en el controller)

router.route('/:id')
    .get(protect, getComplaintById)    // Obtener una denuncia específica
    .put(protect, updateComplaint)     // Actualizar denuncia (con lógica de rol en el controller)
    .delete(protect, deleteComplaint); // Eliminar denuncia (con lógica de rol en el controller)

// Ruta para añadir comentarios
router.post('/:id/comments', protect, addCommentToComplaint);

// Rutas específicas que podrían requerir roles más estrictos
// router.get('/admin/all', protect, authorizeRoles('admin', 'institution'), getAllComplaintsForAdmin);
// router.put('/:id/assign', protect, authorizeRoles('admin', 'institution'), assignComplaint);

module.exports = router;