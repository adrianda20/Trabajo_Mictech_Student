const express = require('express');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const authRoutes = require('./routes/auth');
const complaintRoutes = require('./routes/complaints');
const cors = require('cors'); // Para permitir peticiones desde el frontend

dotenv.config(); // Cargar variables de entorno

connectDB(); // Conectar a la base de datos

const app = express();

// Middlewares
app.use(express.json()); // Habilita el body parser para JSON
app.use(cors()); // Habilita CORS para todas las rutas

// Rutas
app.use('/api/auth', authRoutes);
app.use('/api/complaints', complaintRoutes);

// Ruta de prueba
app.get('/', (req, res) => {
    res.send('API de Mintech_Student funcionando!');
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => console.log(`Servidor corriendo en el puerto ${PORT}`));