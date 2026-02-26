// FILE: backend/src/routes/equipment.routes.js
const express = require('express');
const router  = express.Router();
const auth    = require('../middleware/auth.middleware');
const {
  listEquipment, getEquipment, createEquipment, updateEquipment, deleteEquipment
} = require('../controllers/equipment.controller');

router.get('/',     listEquipment);
router.get('/:id',  getEquipment);
router.post('/',    auth, createEquipment);
router.put('/:id',  auth, updateEquipment);
router.delete('/:id', auth, deleteEquipment);

module.exports = router;
