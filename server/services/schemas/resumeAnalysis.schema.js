const RESUME_ANALYSIS_SCHEMA = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  type: 'object',
  additionalProperties: false,
  required: [
    'match_score',
    'ats_formatting_score',
    'matching_keywords',
    'missing_keywords',
    'suggestions',
    'bullet_improvements',
    'executive_summary'
  ],
  properties: {
    match_score: {
      type: 'integer',
      minimum: 0,
      maximum: 100
    },
    ats_formatting_score: {
      type: 'integer',
      minimum: 0,
      maximum: 100
    },
    matching_keywords: {
      type: 'array',
      maxItems: 40,
      items: {
        type: 'string',
        minLength: 1,
        maxLength: 120
      }
    },
    missing_keywords: {
      type: 'array',
      maxItems: 40,
      items: {
        type: 'string',
        minLength: 1,
        maxLength: 120
      }
    },
    suggestions: {
      type: 'array',
      minItems: 3,
      maxItems: 5,
      items: {
        type: 'string',
        minLength: 1,
        maxLength: 1000
      }
    },
    bullet_improvements: {
      type: 'array',
      maxItems: 10,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['original', 'improved', 'reason'],
        properties: {
          original: {
            type: 'string',
            minLength: 1,
            maxLength: 2000
          },
          improved: {
            type: 'string',
            minLength: 1,
            maxLength: 2000
          },
          reason: {
            type: 'string',
            minLength: 1,
            maxLength: 1000
          }
        }
      }
    },
    executive_summary: {
      type: 'string',
      minLength: 20,
      maxLength: 2000
    }
  }
};

module.exports = {
  RESUME_ANALYSIS_SCHEMA
};
