// FILE: backend/src/controllers/maintenance.controller.js
const pool = require('../config/db');

/* ─── GET /api/maintenance ─── */
async function listMaintenance(req, res, next) {
  try {
    const { equipment_id } = req.query;
    let sql = `
      SELECT m.*, e.code AS equipment_code, e.type AS equipment_type
      FROM maintenance m
      JOIN equipment e ON e.id = m.equipment_id
    `;
    const values = [];
    if (equipment_id) {
      sql += ' WHERE m.equipment_id = ?';
      values.push(equipment_id);
    }
    sql += ' ORDER BY m.created_at DESC';

    const [rows] = await pool.query(sql, values);
    res.json(rows);
  } catch (err) { next(err); }
}

/* ─── GET /api/maintenance/:id ─── */
async function getMaintenance(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT m.*, e.code AS equipment_code FROM maintenance m
       JOIN equipment e ON e.id = m.equipment_id WHERE m.id = ?`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ message: 'Maintenance record not found' });
    res.json(rows[0]);
  } catch (err) { next(err); }
}

/* ─── POST /api/maintenance ─── */
async function createMaintenance(req, res, next) {
  try {
    const { equipment_id, description, date, status, cost } = req.body;

    const errors = [];
    if (!equipment_id)               errors.push('equipment_id: required');
    if (!description || !description.trim()) errors.push('description: required');
    if (!date)                       errors.push('date: required (YYYY-MM-DD)');
    if (errors.length) return res.status(400).json({ message: 'Validation error', details: errors });

    // Verify equipment exists
    const [eq] = await pool.query('SELECT id FROM equipment WHERE id = ?', [equipment_id]);
    if (!eq.length) return res.status(404).json({ message: 'Equipment not found' });

    const safeStatus = ['pending','in_progress','completed'].includes(status) ? status : 'pending';
    const safeCost   = parseFloat(cost) || 0;

    const [result] = await pool.query(
      'INSERT INTO maintenance (equipment_id, description, date, status, cost) VALUES (?, ?, ?, ?, ?)',
      [equipment_id, description.trim(), date, safeStatus, safeCost]
    );

    const [newRow] = await pool.query(
      `SELECT m.*, e.code AS equipment_code FROM maintenance m
       JOIN equipment e ON e.id = m.equipment_id WHERE m.id = ?`,
      [result.insertId]
    );
    res.status(201).json(newRow[0]);
  } catch (err) { next(err); }
}

/* ─── PUT /api/maintenance/:id ─── */
async function updateMaintenance(req, res, next) {
  try {
    const { id } = req.params;
    const [existing] = await pool.query('SELECT id FROM maintenance WHERE id = ?', [id]);
    if (!existing.length) return res.status(404).json({ message: 'Maintenance record not found' });

    const { equipment_id, description, date, status, cost } = req.body;

    // Validate equipment_id if provided
    if (equipment_id) {
      const [eq] = await pool.query('SELECT id FROM equipment WHERE id = ?', [equipment_id]);
      if (!eq.length) return res.status(404).json({ message: 'Equipment not found' });
    }

    const fields = [];
    const values = [];
    if (equipment_id) { fields.push('equipment_id = ?'); values.push(equipment_id); }
    if (description)  { fields.push('description = ?');  values.push(description.trim()); }
    if (date)         { fields.push('date = ?');          values.push(date); }
    if (status && ['pending','in_progress','completed'].includes(status)) {
      fields.push('status = ?'); values.push(status);
    }
    if (cost !== undefined) { fields.push('cost = ?'); values.push(parseFloat(cost) || 0); }

    if (!fields.length) return res.status(400).json({ message: 'No fields to update' });

    values.push(id);
    await pool.query(`UPDATE maintenance SET ${fields.join(', ')} WHERE id = ?`, values);

    const [updated] = await pool.query(
      `SELECT m.*, e.code AS equipment_code FROM maintenance m
       JOIN equipment e ON e.id = m.equipment_id WHERE m.id = ?`,
      [id]
    );
    res.json(updated[0]);
  } catch (err) { next(err); }
}

/* ─── DELETE /api/maintenance/:id ─── */
async function deleteMaintenance(req, res, next) {
  try {
    const { id } = req.params;
    const [existing] = await pool.query('SELECT id FROM maintenance WHERE id = ?', [id]);
    if (!existing.length) return res.status(404).json({ message: 'Maintenance record not found' });

    await pool.query('DELETE FROM maintenance WHERE id = ?', [id]);
    res.json({ message: 'Maintenance record deleted' });
  } catch (err) { next(err); }
}

module.exports = { listMaintenance, getMaintenance, createMaintenance, updateMaintenance, deleteMaintenance };
