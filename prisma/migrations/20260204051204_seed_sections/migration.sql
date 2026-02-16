-- Data migration: Insert static section data
-- These sections are required for the evaluation system to function

-- Insert sections (using UPSERT via ON CONFLICT)
INSERT INTO "section" (id, name, description, display_order)
VALUES
  (
    '550e8400-e29b-41d4-a716-446655440001',
    'Technical Viability',
    'Evaluates technical feasibility, innovation level, and implementation readiness of the proposed project',
    1
  ),
  (
    '550e8400-e29b-41d4-a716-446655440002',
    'Financial Viability',
    'Assesses budget adequacy, financial sustainability, and resource allocation efficiency',
    2
  ),
  (
    '550e8400-e29b-41d4-a716-446655440003',
    'Market Potential',
    'Analyzes market opportunity, competitive landscape, and commercialization potential',
    3
  ),
  (
    '550e8400-e29b-41d4-a716-446655440004',
    'Management Capability',
    'Assesses leadership quality, decision-making processes, and strategic planning capabilities',
    4
  ),
  (
    '550e8400-e29b-41d4-a716-446655440005',
    'Socio-Economic Impact',
    'Evaluates potential social benefits, economic contributions, and community development impact',
    5
  ),
  (
    '550e8400-e29b-41d4-a716-446655440006',
    'Environmental and Health Impact & Gender Sensitivity',
    'Assesses environmental sustainability, health and safety considerations, and gender inclusivity',
    6
  )
ON CONFLICT (id) 
DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  display_order = EXCLUDED.display_order;
