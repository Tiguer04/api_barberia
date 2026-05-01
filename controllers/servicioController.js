const { pool } = require("../config/database-config");

// CREATE --> Crear un nuevo servicio

const createService = async (req, res) => {
  try {
    const {nombre, descripcion, precio, duracion_minutos, categoria} = req.body;
    if (!nombre || !precio || !duracion_minutos || !categoria) { // En mi caso, ninguno de estos campos debe ser nulo.
      return res.status(400).json({
        success: false,
        message: "Los campos nombre, precio, duracion_minutos y categoria son requeridos",
      });
    }

    if (precio <= 0 || duracion_minutos <= 0) { // Se valida que precio y duracion_minutos sean positivos.
      return res.status(400).json({
        success: false,
        message: "El precio y la duración deben ser valores positivos",
      });
    }

    const [result] = await pool.query(
      `INSERT INTO servicio (nombre, descripcion, precio, duracion_minutos, categoria) 
            VALUES (?,?,?,?,?)`,
      [nombre, descripcion || null, precio, duracion_minutos, categoria],
    );

    const [newServicio] = await pool.query(
      "SELECT * FROM servicio WHERE id_servicio = ?",
      [result.insertId],
    );

    res.status(201).json({
      success: true,
      message: "Servicio creado exitosamente",
      data: newServicio[0],
    });
  } catch (error) {
    console.error(error);
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(400).json({
        success: false,
        message: "El nombre del servicio ya está registrado",
      });
    }
    res.status(500).json({
      success: false,
      message: "Error al crear el servicio",
      error: error.message,
    });
  }
};


// READ --> Obtener todos los servicios

const getServices = async (req, res) => {
  try {
    // Obtener todos los servicios con veces solicitados
    const [servicios] = await pool.query(`
            SELECT s.*,
              COUNT(DISTINCT dc.id_detalle) AS veces_solicitado
              FROM servicio s
              LEFT JOIN detalle_cita dc ON dc.id_servicio = s.id_servicio
              GROUP BY s.id_servicio
              ORDER BY categoria ASC, veces_solicitado DESC
        `);

    res.json({
      success: true,
      count: servicios.length,
      data: servicios,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Error al obtener los servicios",
      error: error.message,
    });
  }
};

// READ --> Obtener servicio por ID

const getServiceById = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Obtener datos del servicio
        const [servicios] = await pool.query(`

          SELECT s.*,
              COUNT(DISTINCT dc.id_detalle) AS veces_solicitado,
              COALESCE(SUM(dc.precio_aplicado), 0) AS total_recaudado
              FROM servicio s
              LEFT JOIN detalle_cita dc ON dc.id_servicio = s.id_servicio
              WHERE s.id_servicio = ?
              GROUP BY s.id_servicio
        `, [id]);
        
        if (servicios.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Servicio no encontrado'
            });
        }
        
        res.json({
            success: true,
            data: {
                ...servicios[0]
            }
        });
        
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener el servicio',
            error: error.message
        });
    }
};


//UPDATE --> Actualizar servicio

const updateService = async (req, res) => {
    try {
        const { id } = req.params;
        const { nombre, descripcion, precio, duracion_minutos, categoria } = req.body;
        
        // Verificar si el servicio existe
        const [existe] = await pool.query(
            'SELECT id_servicio FROM servicio WHERE id_servicio = ?',
            [id]
        );
        
        if (existe.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Servicio no encontrado'
            });
        }

        if (precio !== undefined && precio <= 0) {
              return res.status(400).json({
                  success: false,
                  message: 'El precio debe ser un valor positivo'
              });
          }

        if (duracion_minutos !== undefined && duracion_minutos <= 0) {
              return res.status(400).json({
                  success: false,
                  message: 'La duración debe ser un valor positivo'
              });
          }
          
        // Construir la consulta dinámicamente
        const updates = [];
        const values = [];

        if (nombre !== undefined) {
            updates.push('nombre = ?');
            values.push(nombre);
        }
        if (descripcion !== undefined) {
            updates.push('descripcion = ?');
            values.push(descripcion);
        }
        if (precio !== undefined) {
            updates.push('precio = ?');
            values.push(precio);
        }
        if (duracion_minutos !== undefined) {
            updates.push('duracion_minutos = ?');
            values.push(duracion_minutos);
        }
        if (categoria !== undefined) {
            updates.push('categoria = ?');
            values.push(categoria);
        }
                
        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No hay datos para actualizar'
            });
        }
        
        values.push(id);
        
        const [result] = await pool.query(
            `UPDATE servicio SET ${updates.join(', ')} WHERE id_servicio = ?`,
            values
        );
        
        // Obtener el servicio actualizado
        const [updatedServicio] = await pool.query(
            'SELECT * FROM servicio WHERE id_servicio = ?',
            [id]
        );
        
        res.json({
            success: true,
            message: 'Servicio actualizado exitosamente',
            data: updatedServicio[0]
        });
        
    } catch (error) {
        console.error(error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({
                success: false,
                message: 'El nombre del servicio ya está registrado'
            });
        }
        res.status(500).json({
            success: false,
            message: 'Error al actualizar el servicio',
            error: error.message
        });
    }
};


// DELETE --> Eliminar servicio

const deleteService = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Verificar si el servicio existe
        const [existe] = await pool.query(
            'SELECT id_servicio FROM servicio WHERE id_servicio = ?',
            [id]
        );
        
        if (existe.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Servicio no encontrado'
            });
        }
        
        // Verificar si tiene detalle_citas (por la restricción FOREIGN KEY)
        const [detallesCita] = await pool.query(
            'SELECT COUNT(*) as total FROM detalle_cita WHERE id_servicio = ?',
            [id]
        );
        
        if (detallesCita[0].total > 0) {
            return res.status(400).json({
                success: false,
                message: `No se puede eliminar el servicio porque tiene ${detallesCita[0].total} detalle(s) cita asociada(s)`
            });
        }
        
        // Eliminar servicio
        const [result] = await pool.query(
            'DELETE FROM servicio WHERE id_servicio = ?',
            [id]
        );
        
        res.json({
            success: true,
            message: 'Servicio eliminado exitosamente',
            data: { id_servicio: parseInt(id) }
        });
        
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error al eliminar el servicio',
            error: error.message
        });
    }
};

module.exports = {createService, getServices, getServiceById, updateService, deleteService};
