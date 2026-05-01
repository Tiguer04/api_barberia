const express = require('express');
const router = express.Router();

const {createClient, getClients, getClientById, updateClient, deleteClient} = require('../controllers/clientController');

// Ruta para crear un cliente

router.post('/', createClient);
router.get('/', getClients);
router.get('/:id', getClientById);
router.put('/:id', updateClient);
router.delete('/:id', deleteClient);


module.exports = router;