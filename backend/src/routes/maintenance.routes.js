// FILE: backend/src/routes/maintenance.routes.js
const express = require('express');
const router  = express.Router();
const auth    = require('../middleware/auth.middleware');
const {
  listMaintenance, getMaintenance, createMaintenance, updateMaintenance, deleteMaintenance
} = require('../controllers/maintenance.controller');

router.get('/',     listMaintenance);
router.get('/:id',  getMaintenance);
router.post('/',    auth, createMaintenance);
router.put('/:id',  auth, updateMaintenance);
router.delete('/:id', auth, deleteMaintenance);

module.exports = router;
