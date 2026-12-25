const express = require('express');
const router = express.Router();
const { getSalaries, addSalary, getSalaryStats } = require('../controllers/salaryController');

// Community salaries can be viewed openly or contributed to anonymously
router.get('/', getSalaries);
router.get('/stats', getSalaryStats);
router.post('/', addSalary);

module.exports = router;
