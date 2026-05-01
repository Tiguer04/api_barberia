const { pool } = require("../config/database-config");

// CREATE --> Crear un nuevo barbero

const createBarber = async (req, res) => {
  try {
    const {nombre, apellido, telefono, email, especialidad, fecha_contratacion, salario, activo} = req.body;
    if (!nombre || !apellido || !telefono || !fecha_contratacion) { // En mi caso, ninguno de estos campos debe ser nulo.
      return res.status(400).json({
        success: false,
        message: "Los campos nombre, apellido, teléfono y fecha_contratacion son requeridos",
      });
    }

    const [result] = await pool.query(
      `INSERT INTO barbero (nombre, apellido, telefono, email, especialidad, fecha_contratacion, salario, activo) 
            VALUES (?,?,?,?,?,?,?,?)`,
      [nombre, apellido, telefono, email || null, especialidad || null, fecha_contratacion, salario || null, activo ?? true],
    );

    const [newBarbero] = await pool.query(
      "SELECT * FROM barbero WHERE id_barbero = ?",
      [result.insertId],
    );

    res.status(201).json({
      success: true,
      message: "Barbero creado exitosamente",
      data: newBarbero[0],
    });
  } catch (error) {
    console.error(error);
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(400).json({
        success: false,
        message: "El teléfono o email ya está registrado",
      });
    }
    res.status(500).json({
      success: false,
      message: "Error al crear el barbero",
      error: error.message,
    });
  }
};

// READ --> Obtener todos los barberos

const getBarbers = async (req, res) => {
  try {
    // Obtener todos los barberos con estadísticas de citas
    const [barberos] = await pool.query(`
            SELECT 
                b.id_barbero,
                b.nombre,
                b.apellido,
                b.telefono,
                b.email,
                b.especialidad,
                b.fecha_contratacion,
                b.salario,
                b.activo,
                COUNT(DISTINCT ct.id_cita) AS total_citas,
                COALESCE(SUM(dc.precio_aplicado), 0) AS total_cobrado,
                MAX(ct.fecha) AS ultima_cita,
                (SELECT MAX(ct2.hora) FROM cita ct2 WHERE fecha = MAX(ct.fecha)) AS hora_ultima_cita
            FROM barbero b
            LEFT JOIN cita ct ON b.id_barbero = ct.id_barbero AND ct.estado = 'completada'
            LEFT JOIN detalle_cita dc ON ct.id_cita = dc.id_cita
            GROUP BY b.id_barbero
            ORDER BY b.apellido, b.nombre
        `);

    res.json({
      success: true,
      count: barberos.length,
      data: barberos,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Error al obtener los barberos",
      error: error.message,
    });
  }
};

// READ --> Obtener un barbero por ID

const getBarberById = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Obtener datos del barbero
        const [barberos] = await pool.query(`
            SELECT 
                b.*,
                COUNT(DISTINCT ct.id_cita) AS total_citas,
                COALESCE(SUM(dc.precio_aplicado), 0) AS suma_total_cobrado
            FROM barbero b
            LEFT JOIN cita ct ON b.id_barbero = ct.id_barbero AND ct.estado = 'completada'
            LEFT JOIN detalle_cita dc ON ct.id_cita = dc.id_cita
            WHERE b.id_barbero = ?
            GROUP BY b.id_barbero
        `, [id]);
        
        if (barberos.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Barbero no encontrado'
            });
        }
        
        // Obtener historial de citas del barbero
        const [citas] = await pool.query(`
            SELECT 
                ct.id_cita,
                ct.fecha,
                ct.hora,
                ct.estado,
                c.nombre AS cliente_nombre,
                c.apellido AS cliente_apellido,
                GROUP_CONCAT(s.nombre SEPARATOR ', ') AS servicios,
                SUM(dc.precio_aplicado) AS total_cobrado
            FROM cita ct
            JOIN cliente c ON c.id_cliente = ct.id_cliente
            JOIN detalle_cita dc ON ct.id_cita = dc.id_cita
            JOIN servicio s ON dc.id_servicio = s.id_servicio
            WHERE ct.id_barbero = ?
            GROUP BY ct.id_cita
            ORDER BY ct.fecha DESC, ct.hora DESC;
        `, [id]);
        
        res.json({
            success: true,
            data: {
                ...barberos[0],
                citas
            }
        });
        
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener el barbero',
            error: error.message
        });
    }
};

//UPDATE --> Actualizar un barbero


const updateBarber = async (req, res) => {
    try {
        const { id } = req.params;
        const { nombre, apellido, telefono, email, especialidad, fecha_contratacion, salario, activo } = req.body;
        
        // Verificar si el barbero existe
        const [existe] = await pool.query(
            'SELECT id_barbero FROM barbero WHERE id_barbero = ?',
            [id]
        );
        
        if (existe.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Barbero no encontrado'
            });
        }
        
        // Construir la consulta dinámicamente
        const updates = [];
        const values = [];
        
        if (nombre !== undefined) {
            updates.push('nombre = ?');
            values.push(nombre);
        }
        if (apellido !== undefined) {
            updates.push('apellido = ?');
            values.push(apellido);
        }
        if (telefono !== undefined) {
            updates.push('telefono = ?');
            values.push(telefono);
        }
        if (email !== undefined) {
            updates.push('email = ?');
            values.push(email);
        }
        if (especialidad !== undefined) {
            updates.push('especialidad = ?');
            values.push(especialidad);
        }

        if (fecha_contratacion !== undefined) {
            updates.push('fecha_contratacion = ?');
            values.push(fecha_contratacion);
        }

        if (salario !== undefined) {
            updates.push('salario = ?');
            values.push(salario);
        }

        if (activo !== undefined) {
            updates.push('activo = ?');
            values.push(activo);
        }
                
        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No hay datos para actualizar'
            });
        }
        
        values.push(id);
        
        const [result] = await pool.query(
            `UPDATE barbero SET ${updates.join(', ')} WHERE id_barbero = ?`,
            values
        );
        
        // Obtener el barbero actualizado
        const [updatedBarbero] = await pool.query(
            'SELECT * FROM barbero WHERE id_barbero = ?',
            [id]
        );
        
        res.json({
            success: true,
            message: 'Barbero actualizado exitosamente',
            data: updatedBarbero[0]
        });
        
    } catch (error) {
        console.error(error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({
                success: false,
                message: 'El teléfono o email ya está registrado por otro barbero'
            });
        }
        res.status(500).json({
            success: false,
            message: 'Error al actualizar el barbero',
            error: error.message
        });
    }
};


// DELETE --> Eliminar un barbero

const deleteBarber = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Verificar si el barbero existe
        const [existe] = await pool.query(
            'SELECT id_barbero FROM barbero WHERE id_barbero = ?',
            [id]
        );
        
        if (existe.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Barbero no encontrado'
            });
        }
        
        // Verificar si tiene citas (por la restricción FOREIGN KEY)
        const [citas] = await pool.query(
            'SELECT COUNT(*) as total FROM cita WHERE id_barbero = ?',
            [id]
        );
        
        if (citas[0].total > 0) {
            return res.status(400).json({
                success: false,
                message: `No se puede eliminar el barbero porque tiene ${citas[0].total} cita(s) asociada(s)`
            });
        }
        
        // Eliminar barbero
        const [result] = await pool.query(
            'DELETE FROM barbero WHERE id_barbero = ?',
            [id]
        );
        
        res.json({
            success: true,
            message: 'Barbero eliminado exitosamente',
            data: { id_barbero: parseInt(id) }
        });
        
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Error al eliminar el barbero',
            error: error.message
        });
    }
};

module.exports = {createBarber, getBarbers, getBarberById, updateBarber, deleteBarber};
