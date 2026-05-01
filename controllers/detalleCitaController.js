const { pool } = require("../config/database-config");

// CREATE --> Crear un nuevo detalle_cita

const createDetalle = async (req, res) => {
  try {
    const { id_cita, id_servicio, observaciones } = req.body;
    if (!id_cita || !id_servicio) {
      return res.status(400).json({
        success: false,
        message: "Los campos id_cita e id_servicio son requeridos",
      });
    }

    const [citaExiste] = await pool.query(
            'SELECT id_cita FROM cita WHERE id_cita = ?',
            [id_cita]
        );
        
        if (citaExiste.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Cita no encontrada'
            });
        }

    const [servicioExiste] = await pool.query(
            'SELECT id_servicio FROM servicio WHERE id_servicio = ?',
            [id_servicio]
        );
        
        if (servicioExiste.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Servicio no encontrado'
            });
        }

    const [precioServicio] = await pool.query(
      'SELECT precio FROM servicio WHERE id_servicio = ?',
      [id_servicio]
     );
     
     const precioConvertido = (parseFloat(Object.values(precioServicio[0])).toFixed(2));
        
    const [result] = await pool.query(
      `INSERT INTO detalle_cita (id_cita, id_servicio, precio_aplicado, observaciones) 
            VALUES (?,?,?,?)`,
      [id_cita, id_servicio, precioConvertido, observaciones || null],
    );

    const [newDetalleCita] = await pool.query(
      "SELECT * FROM detalle_cita WHERE id_detalle = ?",
      [result.insertId],
    );

    res.status(201).json({
      success: true,
      message: "Detalle de la cita creado exitosamente.",
      data: newDetalleCita[0],
    });
  } catch (error) {
    console.error(error);
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(400).json({
        success: false,
        message: "Ya existe un detalle de la cita con los datos ingresados.",
      });
    }
    res.status(500).json({
      success: false,
      message: "Error al crear el detalle de la cita.",
      error: error.message,
    });
  }
};


// READ --> Obtener todos los detalles

const getDetalles = async (req, res) => {
  try {

    const [detalles] = await pool.query(`
            SELECT
            dc.id_detalle,
            dc.id_cita,
            s.nombre AS servicio,
            dc.precio_aplicado,
            s.duracion_minutos,
            ct.fecha,
            ct.hora

            FROM detalle_cita dc

            LEFT JOIN servicio s ON s.id_servicio = dc.id_servicio
            LEFT JOIN cita ct ON ct.id_cita = dc.id_cita

            ORDER BY ct.fecha DESC, ct.hora DESC
        `);

    res.json({
      success: true,
      count: detalles.length,
      data: detalles,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Error al obtener los detalles",
      error: error.message,
    });
  }
};


// READ --> Obtener detalle por ID

const getDetalleById = async (req, res) => {
    try {
        const { id } = req.params;
        
        const [detalles] = await pool.query(`
            SELECT
              dc.id_detalle,
              dc.id_cita,
              s.nombre AS servicio,
              dc.precio_aplicado,
              s.duracion_minutos,
              ct.fecha,
              ct.hora

              FROM detalle_cita dc

              LEFT JOIN servicio s ON s.id_servicio = dc.id_servicio
              LEFT JOIN cita ct ON ct.id_cita = dc.id_cita

              WHERE dc.id_detalle = ?;
        `, [id]);
        
        if (detalles.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Detalle no encontrado'
            });
        }
        
        res.json({
            success: true,
            data: {
                ...detalles[0],
            }
        });
        
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener el detalle',
            error: error.message
        });
    }
};

//UPDATE --> Actualizar detalle

const updateDetalle = async (req, res) => {
    try {
        const { id } = req.params;
        const { id_cita, id_servicio, observaciones } = req.body;
        
        // Verificar si el detalle existe
        const [existe] = await pool.query(
            'SELECT id_detalle FROM detalle_cita WHERE id_detalle = ?',
            [id]
        );
        
        if (existe.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Detalle no encontrado'
            });
        }
        
        // Construir la consulta dinámicamente
        const updates = [];
        const values = [];
        
        if (id_cita !== undefined) {

        const [citaExiste] = await pool.query(
            'SELECT id_cita FROM cita WHERE id_cita = ?',
            [id_cita]
        );
        
        if (citaExiste.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Cita no encontrada'
            });
        }

            updates.push('id_cita = ?');
            values.push(id_cita);
        }
  
        if (id_servicio !== undefined) {

            const [servicioExiste] = await pool.query(
            'SELECT id_servicio FROM servicio WHERE id_servicio = ?',
            [id_servicio]
        );
        
        if (servicioExiste.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Servicio no encontrado'
            });
        }

            updates.push('id_servicio = ?');
            values.push(id_servicio);

          const [precioServicio] = await pool.query(
          'SELECT precio FROM servicio WHERE id_servicio = ?',
          [id_servicio]
        );
        
        const precioConvertido = (parseFloat(Object.values(precioServicio[0])).toFixed(2));

          updates.push('precio_aplicado = ?');
          values.push(precioConvertido);

        }

        if (observaciones !== undefined) {
            updates.push('observaciones = ?');
            values.push(observaciones);
        }
      
        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No hay datos para actualizar'
            });
        }
        
        values.push(id);
        
        const [result] = await pool.query(
            `UPDATE detalle_cita SET ${updates.join(', ')} WHERE id_detalle = ?`,
            values
        );
        
        const [updatedDetalle] = await pool.query(
            'SELECT * FROM detalle_cita WHERE id_detalle = ?',
            [id]
        );
        
        res.json({
            success: true,
            message: 'Detalle actualizado exitosamente',
            data: updatedDetalle[0]
        });
        
    } catch (error) {
        console.error(error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({
                success: false,
                message: 'Ya existe un detalle con los datos ingresados.'
            });
        }
        res.status(500).json({
            success: false,
            message: 'Error al actualizar el detalle',
            error: error.message
        });
    }
};

// DELETE --> Eliminar detalle

const deleteDetalle = async (req, res) => {
    try {
        const { id } = req.params;
        
        const [existe] = await pool.query(
            'SELECT id_detalle FROM detalle_cita WHERE id_detalle = ?',
            [id]
        );
        
        if (existe.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Detalle no encontrado'
            });
        }
                
        // Eliminar detalle
        const [result] = await pool.query(
            'DELETE FROM detalle_cita WHERE id_detalle = ?',
            [id]
        );
        
        res.json({
            success: true,
            message: 'Detalle eliminado exitosamente',
            data: { id_detalle: parseInt(id) }
        });
        
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error al eliminar el detalle',
            error: error.message
        });
    }
};

module.exports = { createDetalle, getDetalles, getDetalleById, updateDetalle, deleteDetalle };
