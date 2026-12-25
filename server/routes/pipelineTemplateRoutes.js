const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const {
  getPipelineTemplates,
  createPipelineTemplate,
  deletePipelineTemplate
} = require('../controllers/pipelineTemplateController');

router.use(authMiddleware);

router.get('/', getPipelineTemplates);
router.post('/', createPipelineTemplate);
router.delete('/:id', deletePipelineTemplate);

module.exports = router;
