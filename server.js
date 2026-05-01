const express = require('express');
const cors = require('cors');

require('dotenv').config();

const {testConnection} = require('./config/database-config');

const clientRoutes = require('./routes/clientRoutes');

const barberRoutes = require('./routes/barberRoutes');

const servicioRoutes = require('./routes/servicioRoutes');

const citaRoutes = require('./routes/citaRoutes');

const detalleCitaRoutes = require('./routes/detalleCitaRoutes')

const app = express();

const PORT = process.env.PORT || 3001;

//Middleware
app.use(cors());
app.use(express.json());

//Rutas
app.use('/api/clientes', clientRoutes);

app.use('/api/barberos', barberRoutes);

app.use('/api/servicios', servicioRoutes);

app.use('/api/citas', citaRoutes);

app.use('/api/detalles-cita', detalleCitaRoutes);

app.get('/', (req, res) =>{
  res.json({
    message: 'API de Barbería',
    version: '1.0.0',
    endpoints:{
      clientes:{
        obtenerTodos: 'GET /api/clientes',
        obtenerPorId: 'GET /api/clientes/:id',
        crear: 'POST /api/clientes',
        editarPorId: 'PUT /api/clientes/:id',
        eliminarPorId: 'DELETE /api/clientes/:id'
      },
      barberos:{
        obtenerTodos: 'GET /api/barberos',
        obtenerPorId: 'GET /api/barberos/:id',
        crear: 'POST /api/barberos',
        editarPorId: 'PUT /api/barberos/:id',
        eliminarPorId: 'DELETE /api/barberos/:id'
      },
      servicios:{
        obtenerTodos: 'GET /api/servicios',
        obtenerPorId: 'GET /api/servicios/:id',
        crear: 'POST /api/servicios',
        editarPorId: 'PUT /api/servicios/:id',
        eliminarPorId: 'DELETE /api/servicios/:id'
      },
      citas:{
        obtenerTodas: 'GET /api/citas',
        obtenerPorId: 'GET /api/citas/:id',
        crear: 'POST /api/citas',
        editarPorId: 'PUT /api/citas/:id',
        eliminarPorId: 'DELETE /api/citas/:id'
      }
    }
  })
})


async function startServer() {
  
  const dbConnected = await testConnection();

  if(!dbConnected){
    console.error('No se pudo conectar a la base de datos. Saliendo...');
    process.exit(1);
  }

  app.listen(PORT, () =>{
    console.log(`Servidor corriendo en http://localhost:${PORT}`)
  });

}

startServer();