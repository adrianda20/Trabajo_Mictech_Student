const mongoose = require('mongoose');

const ComplaintSchema = new mongoose.Schema({
    user: { // Quién hizo la denuncia (si no es anónimo)
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: false // Puede ser anónimo
    },
    title: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    status: { // Corresponde a "Por hacer", "Haciendo", "Pruebas", "Hecho"
        type: String,
        enum: ['Por hacer', 'Haciendo', 'Pruebas', 'Hecho'],
        default: 'Por hacer'
    },
    isAnonymous: {
        type: Boolean,
        default: false
    },
    attachments: [ // Para adjuntar evidencia
        {
            filename: String,
            path: String, // En un proyecto real, almacenarías URLs a un servicio de almacenamiento (AWS S3, Cloudinary)
            mimetype: String
        }
    ],
    comments: [ // Para subconsultas o avance del caso
        {
            user: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User'
            },
            text: String,
            createdAt: {
                type: Date,
                default: Date.now
            }
        }
    ],
    // Campos adicionales basados en la imagen y funcionalidades:
    // Podrías añadir un campo para "institución asignada" si se gestionan por ellas.
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User', // Podría ser un admin o una institución
        required: false
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Complaint', ComplaintSchema);