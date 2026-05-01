const express = require('express');
const router = express.Router();

const {createDetalle, getDetalles, getDetalleById, updateDetalle, deleteDetalle} = require('../controllers/detalleCitaController');

router.post('/', createDetalle);
router.get('/', getDetalles);
router.get('/:id', getDetalleById);
router.put('/:id', updateDetalle);
router.delete('/:id', deleteDetalle);

module.exports = router;