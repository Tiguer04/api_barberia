const { pool } = require("../config/database-config");

// CREATE --> Crear una nueva cita

const createCita = async (req, res) => {
  try {
    const { id_cliente, id_barbero, fecha, hora, estado, notas } = req.body;
    if (!id_cliente || !id_barbero || !fecha || !hora) {
      return res.status(400).json({
        success: false,
        message: "Los campos id_cliente, id_barbero, fecha y hora son requeridos",
      });
    }

    const [clienteExiste] = await pool.query(
            'SELECT id_cliente FROM cliente WHERE id_cliente = ?',
            [id_cliente]
        );
        
        if (clienteExiste.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Cliente no encontrado'
            });
        }

    const [barberoExiste] = await pool.query(
            'SELECT id_barbero FROM barbero WHERE id_barbero = ?',
            [id_barbero]
        );
        
        if (barberoExiste.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Barbero no encontrado'
            });
        }

        if(estado && estado !== 'pendiente' && estado !== 'confirmada' && estado !== 'cancelada' && estado !== 'completada'){
          return res.status(400).json({
                    success: false,
                    message: 'Valores válidos para el campo estado: pendiente, confirmada, cancelada, completada'
                });
        }
        
    const [result] = await pool.query(
      `INSERT INTO cita (id_cliente, id_barbero, fecha, hora, estado, notas) 
            VALUES (?,?,?,?,?,?)`,
      [id_cliente, id_barbero, fecha, hora, estado ?? 'pendiente', notas || null],
    );

    const [newCita] = await pool.query(
      "SELECT * FROM cita WHERE id_cita = ?",
      [result.insertId],
    );

    res.status(201).json({
      success: true,
      message: "Cita creada exitosamente",
      data: newCita[0],
    });
  } catch (error) {
    console.error(error);
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(400).json({
        success: false,
        message: "Ya existe una cita con los datos ingresados.",
      });
    }
    res.status(500).json({
      success: false,
      message: "Error al crear la cita",
      error: error.message,
    });
  }
};


// READ --> Obtener todas las citas

const getCitas = async (req, res) => {
  try {
    // Obtener todas las citas
    const [citas] = await pool.query(`
            SELECT 
              ct.id_cita,
              CONCAT(b.nombre, ' ', b.apellido) AS barbero,
              CONCAT(c.nombre, ' ', c.apellido) AS cliente,
              ct.fecha,
              ct.hora,
              ct.estado,
              ct.notas, 
              ct.fecha_creacion,
              COALESCE(SUM(dc.precio_aplicado), 0) AS precio_total,
              GROUP_CONCAT(s.nombre SEPARATOR ', ') AS servicios_aplicados,
              GROUP_CONCAT(dc.observaciones SEPARATOR ', ') AS observaciones

              FROM cita ct

              LEFT JOIN barbero b ON b.id_barbero = ct.id_barbero
              LEFT JOIN cliente c ON c.id_cliente = ct.id_cliente
              LEFT JOIN detalle_cita dc ON dc.id_cita = ct.id_cita
              LEFT JOIN servicio s ON s.id_servicio = dc.id_servicio

              GROUP BY ct.id_cita

              ORDER BY ct.fecha DESC, ct.hora DESC;
        `);

    res.json({
      success: true,
      count: citas.length,
      data: citas,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Error al obtener las citas",
      error: error.message,
    });
  }
};

// READ --> Obtener cita por ID

const getCitaById = async (req, res) => {
    try {
        const { id } = req.params;
        
        const [citas] = await pool.query(`
            SELECT 
              ct.id_cita,
              CONCAT(b.nombre, ' ', b.apellido) AS barbero,
              CONCAT(c.nombre, ' ', c.apellido) AS cliente,
              ct.fecha,
              ct.hora,
              ct.estado,
              ct.notas, 
              ct.fecha_creacion,
              COALESCE(SUM(dc.precio_aplicado), 0) AS precio_total

              FROM cita ct

              LEFT JOIN barbero b ON b.id_barbero = ct.id_barbero
              LEFT JOIN cliente c ON c.id_cliente = ct.id_cliente
              LEFT JOIN detalle_cita dc ON dc.id_cita = ct.id_cita

              WHERE ct.id_cita = ?

              GROUP BY ct.id_cita
        `, [id]);
        
        if (citas.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Cita no encontrada'
            });
        }
        
        // Obtener detalles de la cita
        const [detalles] = await pool.query(`
            SELECT 
              dc.id_detalle,
              s.nombre AS servicio_aplicado,
              dc.precio_aplicado AS precio_por_servicio,
              dc.observaciones

              FROM detalle_cita dc

              JOIN cita ct ON ct.id_cita = dc.id_cita
              JOIN servicio s ON s.id_servicio = dc.id_servicio

              WHERE ct.id_cita = ?
        `, [id]);
        
        res.json({
            success: true,
            data: {
                ...citas[0],
                detalles
            }
        });
        
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener la cita',
            error: error.message
        });
    }
};

//UPDATE --> Actualizar cita

const updateCita = async (req, res) => {
    try {
        const { id } = req.params;
        const { id_cliente, id_barbero, fecha, hora, estado, notas } = req.body;
        
        // Verificar si el cliente existe
        const [existe] = await pool.query(
            'SELECT id_cita FROM cita WHERE id_cita = ?',
            [id]
        );
        
        if (existe.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Cita no encontrada'
            });
        }
        
        // Construir la consulta dinámicamente
        const updates = [];
        const values = [];
        
        if (id_cliente !== undefined) {

        const [clienteExiste] = await pool.query(
            'SELECT id_cliente FROM cliente WHERE id_cliente = ?',
            [id_cliente]
        );
        
        if (clienteExiste.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Cliente no encontrado'
            });
        }

            updates.push('id_cliente = ?');
            values.push(id_cliente);
        }
  
        if (id_barbero !== undefined) {

            const [barberoExiste] = await pool.query(
                'SELECT id_barbero FROM barbero WHERE id_barbero = ?',
                [id_barbero]
            );
            
            if (barberoExiste.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Barbero no encontrado'
                });
            }

            updates.push('id_barbero = ?');
            values.push(id_barbero);
        }
        if (fecha !== undefined) {
            updates.push('fecha = ?');
            values.push(fecha);
        }
        if (hora !== undefined) {
            updates.push('hora = ?');
            values.push(hora);
        }
        if (estado !== undefined) {

          if(estado && estado !== 'pendiente' && estado !== 'confirmada' && estado !== 'cancelada' && estado !== 'completada'){
          return res.status(400).json({
                    success: false,
                    message: 'Valores válidos para el campo estado: pendiente, confirmada, cancelada, completada'
                });
          }

            updates.push('estado = ?');
            values.push(estado);
        }

        if (notas !== undefined) {
            updates.push('notas = ?');
            values.push(notas);
        }
                
        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No hay datos para actualizar'
            });
        }
        
        values.push(id);
        
        const [result] = await pool.query(
            `UPDATE cita SET ${updates.join(', ')} WHERE id_cita = ?`,
            values
        );
        
        // Obtener el cliente actualizado
        const [updatedCita] = await pool.query(
            'SELECT * FROM cita WHERE id_cita = ?',
            [id]
        );
        
        res.json({
            success: true,
            message: 'Cita actualizada exitosamente',
            data: updatedCita[0]
        });
        
    } catch (error) {
        console.error(error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({
                success: false,
                message: 'Ya existe una cita con los datos ingresados.'
            });
        }
        res.status(500).json({
            success: false,
            message: 'Error al actualizar la cita',
            error: error.message
        });
    }
};

// DELETE --> Eliminar una cita

const deleteCita = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Verificar si la cita existe
        const [existe] = await pool.query(
            'SELECT id_cita FROM cita WHERE id_cita = ?',
            [id]
        );
        
        if (existe.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Cita no encontrada'
            });
        }
        
        // Verificar si tiene detalle_cita (por la restricción FOREIGN KEY)
        const [detalles] = await pool.query(
            'SELECT COUNT(*) as total FROM detalle_cita WHERE id_cita = ?',
            [id]
        );
        
        if (detalles[0].total > 0) {
            return res.status(400).json({
                success: false,
                message: `No se puede eliminar la cita porque tiene ${detalles[0].total} detalle(s) cita asociado(s)`
            });
        }
        
        // Eliminar cita
        const [result] = await pool.query(
            'DELETE FROM cita WHERE id_cita = ?',
            [id]
        );
        
        res.json({
            success: true,
            message: 'Cita eliminada exitosamente',
            data: { id_cita: parseInt(id) }
        });
        
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error al eliminar la cita',
            error: error.message
        });
    }
};

module.exports = { createCita, getCitas, getCitaById, updateCita, deleteCita };
