// Editorial references only. No runtime import, signs or changes to saved games.
// Face each wing from the courtyard. 0/1/2 = ground/first/second floor.
// 01 and 02 are the left and right stacks. B also has two stair landing doors.
// Each value is an opening ID in public/society/society-layout.json.
// Window-only ground bays are inferred units. Shared lobbies, transoms,
// side windows and rear doors are not additional flats.
export const houses = {
  // A • east court • blender/society/a.py
  'A-001': 'openings-027', // North porch behind the scooter
  'A-002': 'openings-040', // South porch, Hathi
  'A-101': 'openings-031', // Bhide
  'A-102': 'openings-044',
  'A-201': 'openings-034', // Sodhi
  'A-202': 'openings-047',

  // B • north court, exposed stairs • blender/society/b.py
  'B-001': 'openings-002', // Mehta
  'B-002': 'openings-001', // Right window
  'B-101': 'openings-007', // Peach balcony
  'B-102': 'openings-005', // Blue balcony
  'B-103': 'openings-014', // Recessed landing, left neighbour
  'B-104': 'openings-015', // Recessed landing, Gada
  'B-201': 'openings-012',
  'B-202': 'openings-010',

  // C • next to the garden • blender/society/cd.py
  'C-001': 'openings-017', // Left window
  'C-002': 'openings-018', // Right window
  'C-101': 'openings-020', // Iyer
  'C-102': 'openings-021',
  'C-201': 'openings-023', // Popatlal
  'C-202': 'openings-024',

  // D • opposite the exposed stairs • left is higher X after rotation
  'D-001': 'openings-049', // Left window
  'D-002': 'openings-050', // Right window
  'D-101': 'openings-052',
  'D-102': 'openings-053',
  'D-201': 'openings-055',
  'D-202': 'openings-056',
}
