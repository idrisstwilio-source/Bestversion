-- ============================================
-- SCHÉMA SQL POUR APPLICATION SCOUTING
-- Base de données : Supabase (PostgreSQL)
-- ============================================

-- ============================================
-- 1. TABLES DE RÉFÉRENCE
-- ============================================

-- Catégories d'âge
CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  code VARCHAR(1) UNIQUE NOT NULL,
  name_fr VARCHAR(100) NOT NULL,
  name_ar VARCHAR(100) NOT NULL,
  description_ar TEXT,
  description_fr TEXT,
  age_min INT,
  age_max INT,
  color VARCHAR(7),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Cellules (groupes)
CREATE TABLE IF NOT EXISTS cellules (
  id SERIAL PRIMARY KEY,
  code VARCHAR(50) UNIQUE NOT NULL,
  name_ar VARCHAR(100) NOT NULL,
  name_fr VARCHAR(100) NOT NULL,
  category_id INT REFERENCES categories(id) ON DELETE RESTRICT,
  leader_id VARCHAR(50),
  description_ar TEXT,
  description_fr TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Patrouilles
CREATE TABLE IF NOT EXISTS patrouilles (
  id SERIAL PRIMARY KEY,
  number INT NOT NULL,
  name_ar VARCHAR(100),
  name_fr VARCHAR(100),
  cellule_id INT NOT NULL REFERENCES cellules(id) ON DELETE CASCADE,
  leader_id VARCHAR(50),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(number, cellule_id)
);

-- Rôles
CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  code VARCHAR(50) UNIQUE NOT NULL,
  name_ar VARCHAR(100) NOT NULL,
  name_fr VARCHAR(100) NOT NULL,
  description_ar TEXT,
  description_fr TEXT,
  level INT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(code)
);

-- ============================================
-- 2. TABLE UTILISATEURS
-- ============================================

CREATE TABLE IF NOT EXISTS app_users (
  id VARCHAR(50) PRIMARY KEY,
  prenom VARCHAR(100) NOT NULL,
  nom VARCHAR(100) NOT NULL,
  password_hash VARCHAR(255),
  dob DATE,
  phone VARCHAR(20),
  address TEXT,
  cin VARCHAR(50) UNIQUE,
  category_id INT REFERENCES categories(id) ON DELETE SET NULL,
  cellule_id INT REFERENCES cellules(id) ON DELETE SET NULL,
  patrouille_id INT REFERENCES patrouilles(id) ON DELETE SET NULL,
  role_id INT REFERENCES roles(id) ON DELETE SET NULL,
  cellule_nom VARCHAR(100),
  role_cellule_nom VARCHAR(100),
  patrouille_nom VARCHAR(100),
  role_patrouille_nom VARCHAR(100),
  est_patrouille_sup BOOLEAN DEFAULT FALSE,
  niche_id INT,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Tuteurs (responsables/parents)
CREATE TABLE IF NOT EXISTS tutors (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(50) NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  type VARCHAR(50),
  prenom VARCHAR(100) NOT NULL,
  nom VARCHAR(100) NOT NULL,
  cin VARCHAR(50) UNIQUE,
  phone VARCHAR(20),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- 3. TABLES SESSIONS (PROGRAMME)
-- ============================================

CREATE TABLE IF NOT EXISTS sessions (
  id SERIAL PRIMARY KEY,
  code VARCHAR(100) UNIQUE NOT NULL,
  title_ar VARCHAR(200) NOT NULL,
  title_fr VARCHAR(200) NOT NULL,
  description_ar TEXT,
  description_fr TEXT,
  date DATE NOT NULL,
  time_start TIME,
  time_end TIME,
  location_ar VARCHAR(200),
  location_fr VARCHAR(200),
  objectives_ar TEXT,
  objectives_fr TEXT,
  category_id INT REFERENCES categories(id) ON DELETE SET NULL,
  cellule_id INT REFERENCES cellules(id) ON DELETE SET NULL,
  patrouille_id INT REFERENCES patrouilles(id) ON DELETE SET NULL,
  organizer_id VARCHAR(50) REFERENCES app_users(id) ON DELETE SET NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'in_progress', 'completed', 'cancelled')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Participants aux sessions
CREATE TABLE IF NOT EXISTS session_participants (
  id SERIAL PRIMARY KEY,
  session_id INT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  user_id VARCHAR(50) NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  attendance_status VARCHAR(20) CHECK (attendance_status IN ('present', 'absent', 'excused', 'pending')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(session_id, user_id)
);

-- ============================================
-- 4. TABLES RAPPORTS D'ACTIVITÉ
-- ============================================

CREATE TABLE IF NOT EXISTS activity_reports (
  id SERIAL PRIMARY KEY,
  code VARCHAR(100) UNIQUE NOT NULL,
  session_id INT REFERENCES sessions(id) ON DELETE SET NULL,
  title_ar VARCHAR(200) NOT NULL,
  title_fr VARCHAR(200) NOT NULL,
  description_ar TEXT,
  description_fr TEXT,
  report_date DATE NOT NULL,
  location_ar VARCHAR(200),
  location_fr VARCHAR(200),
  objectives_ar TEXT,
  objectives_fr TEXT,
  positive_points_ar TEXT,
  positive_points_fr TEXT,
  negative_points_ar TEXT,
  negative_points_fr TEXT,
  recommendations_ar TEXT,
  recommendations_fr TEXT,
  reporter_id VARCHAR(50) REFERENCES app_users(id) ON DELETE SET NULL,
  category_id INT REFERENCES categories(id) ON DELETE SET NULL,
  cellule_id INT REFERENCES cellules(id) ON DELETE SET NULL,
  patrouille_id INT REFERENCES patrouilles(id) ON DELETE SET NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'approved', 'rejected')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Présence/Absence aux rapports
CREATE TABLE IF NOT EXISTS report_attendees (
  id SERIAL PRIMARY KEY,
  report_id INT NOT NULL REFERENCES activity_reports(id) ON DELETE CASCADE,
  user_id VARCHAR(50) NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  attendance VARCHAR(20) NOT NULL CHECK (attendance IN ('present', 'absent', 'excused')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(report_id, user_id)
);

-- ============================================
-- 5. TABLES ORGANISATION
-- ============================================

-- Projets
CREATE TABLE IF NOT EXISTS projects (
  id SERIAL PRIMARY KEY,
  code VARCHAR(100) UNIQUE NOT NULL,
  title_ar VARCHAR(200) NOT NULL,
  title_fr VARCHAR(200) NOT NULL,
  description_ar TEXT,
  description_fr TEXT,
  objectives_ar TEXT,
  objectives_fr TEXT,
  target_category_id INT REFERENCES categories(id) ON DELETE SET NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'completed', 'archived')),
  start_date DATE,
  end_date DATE,
  created_by VARCHAR(50) REFERENCES app_users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Règles/Statuts
CREATE TABLE IF NOT EXISTS rules (
  id SERIAL PRIMARY KEY,
  code VARCHAR(100) UNIQUE NOT NULL,
  title_ar VARCHAR(200) NOT NULL,
  title_fr VARCHAR(200) NOT NULL,
  content_ar TEXT NOT NULL,
  content_fr TEXT NOT NULL,
  category_id INT REFERENCES categories(id) ON DELETE SET NULL,
  version INT DEFAULT 1,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'archived')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Réunions de niveau supérieur (الدورية العليا)
CREATE TABLE IF NOT EXISTS senior_meetings (
  id SERIAL PRIMARY KEY,
  code VARCHAR(100) UNIQUE NOT NULL,
  title_ar VARCHAR(200) NOT NULL,
  title_fr VARCHAR(200) NOT NULL,
  description_ar TEXT,
  description_fr TEXT,
  date DATE NOT NULL,
  time_start TIME,
  time_end TIME,
  location_ar VARCHAR(200),
  location_fr VARCHAR(200),
  agenda_ar TEXT,
  agenda_fr TEXT,
  minutes_ar TEXT,
  minutes_fr TEXT,
  organizer_id VARCHAR(50) REFERENCES app_users(id) ON DELETE SET NULL,
  level VARCHAR(50),
  status VARCHAR(20) NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'in_progress', 'completed', 'cancelled')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Participants aux réunions
CREATE TABLE IF NOT EXISTS meeting_participants (
  id SERIAL PRIMARY KEY,
  meeting_id INT NOT NULL REFERENCES senior_meetings(id) ON DELETE CASCADE,
  user_id VARCHAR(50) NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  attendance_status VARCHAR(20) CHECK (attendance_status IN ('present', 'absent', 'excused', 'pending')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(meeting_id, user_id)
);

-- ============================================
-- 6. DONNÉES DE RÉFÉRENCE (INITIAL DATA)
-- ============================================

-- Insérer les catégories
INSERT INTO categories (code, name_fr, name_ar, age_min, age_max, color)
VALUES 
  ('Z', 'Brindilles', 'براعم', 5, 6, '#FFD700'),
  ('A', 'Louveteaux', 'أشبال', 7, 8, '#FF6347'),
  ('B', 'Éclaireurs Junior', 'زهـرات', 9, 10, '#FF69B4'),
  ('C', 'Éclaireurs', 'كشاف', 11, 12, '#4169E1'),
  ('D', 'Guides', 'مرشدات', 13, 14, '#32CD32'),
  ('E', 'Éclaireurs Avancés', 'كشاف متقدم', 15, 16, '#FF8C00'),
  ('F', 'Chefs de Patrouille', 'رائدات', 17, 18, '#8B4513'),
  ('G', 'Routiers', 'جوالة', 19, 21, '#4B0082'),
  ('H', 'Chefs', 'دليلات', 22, 30, '#DC143C'),
  ('X', 'Administrateurs', 'رؤساء', 18, 99, '#000000')
ON CONFLICT (code) DO NOTHING;

-- Insérer les rôles
INSERT INTO roles (code, name_fr, name_ar, level)
VALUES 
  ('member', 'Membre', 'عضو', 1),
  ('sub_chief', 'Sous-chef', 'نائب رئيس', 2),
  ('chief', 'Chef', 'رئيس', 3),
  ('admin', 'Administrateur', 'مدير', 4)
ON CONFLICT (code) DO NOTHING;

-- ============================================
-- 7. INDEX POUR LES PERFORMANCES
-- ============================================

CREATE INDEX IF NOT EXISTS idx_app_users_category ON app_users(category_id);
CREATE INDEX IF NOT EXISTS idx_app_users_cellule ON app_users(cellule_id);
CREATE INDEX IF NOT EXISTS idx_app_users_patrouille ON app_users(patrouille_id);
CREATE INDEX IF NOT EXISTS idx_app_users_role ON app_users(role_id);
CREATE INDEX IF NOT EXISTS idx_app_users_cin ON app_users(cin);
CREATE INDEX IF NOT EXISTS idx_app_users_status ON app_users(status);
CREATE INDEX IF NOT EXISTS idx_app_users_created ON app_users(created_at);

CREATE INDEX IF NOT EXISTS idx_sessions_category ON sessions(category_id);
CREATE INDEX IF NOT EXISTS idx_sessions_cellule ON sessions(cellule_id);
CREATE INDEX IF NOT EXISTS idx_sessions_patrouille ON sessions(patrouille_id);
CREATE INDEX IF NOT EXISTS idx_sessions_date ON sessions(date);
CREATE INDEX IF NOT EXISTS idx_sessions_code ON sessions(code);
CREATE INDEX IF NOT EXISTS idx_sessions_status ON sessions(status);

CREATE INDEX IF NOT EXISTS idx_session_participants_session ON session_participants(session_id);
CREATE INDEX IF NOT EXISTS idx_session_participants_user ON session_participants(user_id);

CREATE INDEX IF NOT EXISTS idx_activity_reports_date ON activity_reports(report_date);
CREATE INDEX IF NOT EXISTS idx_activity_reports_code ON activity_reports(code);
CREATE INDEX IF NOT EXISTS idx_activity_reports_category ON activity_reports(category_id);
CREATE INDEX IF NOT EXISTS idx_activity_reports_cellule ON activity_reports(cellule_id);
CREATE INDEX IF NOT EXISTS idx_activity_reports_status ON activity_reports(status);

CREATE INDEX IF NOT EXISTS idx_report_attendees_report ON report_attendees(report_id);
CREATE INDEX IF NOT EXISTS idx_report_attendees_user ON report_attendees(user_id);

CREATE INDEX IF NOT EXISTS idx_tutors_user ON tutors(user_id);

CREATE INDEX IF NOT EXISTS idx_projects_code ON projects(code);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);

CREATE INDEX IF NOT EXISTS idx_rules_code ON rules(code);
CREATE INDEX IF NOT EXISTS idx_rules_status ON rules(status);

CREATE INDEX IF NOT EXISTS idx_meetings_code ON senior_meetings(code);
CREATE INDEX IF NOT EXISTS idx_meetings_date ON senior_meetings(date);
CREATE INDEX IF NOT EXISTS idx_meetings_status ON senior_meetings(status);

CREATE INDEX IF NOT EXISTS idx_meeting_participants_meeting ON meeting_participants(meeting_id);
CREATE INDEX IF NOT EXISTS idx_meeting_participants_user ON meeting_participants(user_id);

CREATE INDEX IF NOT EXISTS idx_cellules_category ON cellules(category_id);
CREATE INDEX IF NOT EXISTS idx_cellules_code ON cellules(code);

CREATE INDEX IF NOT EXISTS idx_patrouilles_cellule ON patrouilles(cellule_id);

-- ============================================
-- 8. VUES UTILES
-- ============================================

-- Vue pour obtenir les infos utilisateur complètes
CREATE OR REPLACE VIEW user_complete_info AS
SELECT 
  u.id,
  u.prenom,
  u.nom,
  u.dob,
  u.phone,
  u.cin,
  u.status,
  c.code as category_code,
  c.name_ar as category_name_ar,
  c.name_fr as category_name_fr,
  cel.code as cellule_code,
  cel.name_ar as cellule_name_ar,
  cel.name_fr as cellule_name_fr,
  pat.number as patrouille_number,
  pat.name_ar as patrouille_name_ar,
  pat.name_fr as patrouille_name_fr,
  r.code as role_code,
  r.name_ar as role_name_ar,
  r.name_fr as role_name_fr,
  u.created_at,
  u.updated_at
FROM app_users u
LEFT JOIN categories c ON u.category_id = c.id
LEFT JOIN cellules cel ON u.cellule_id = cel.id
LEFT JOIN patrouilles pat ON u.patrouille_id = pat.id
LEFT JOIN roles r ON u.role_id = r.id;

-- Vue pour les sessions avec infos complètes
CREATE OR REPLACE VIEW sessions_complete_info AS
SELECT 
  s.id,
  s.code,
  s.title_ar,
  s.title_fr,
  s.date,
  s.time_start,
  s.time_end,
  s.location_ar,
  s.location_fr,
  s.objectives_ar,
  s.objectives_fr,
  c.code as category_code,
  c.name_ar as category_name_ar,
  c.name_fr as category_name_fr,
  cel.code as cellule_code,
  cel.name_ar as cellule_name_ar,
  pat.number as patrouille_number,
  COUNT(DISTINCT sp.user_id) as participant_count,
  s.status,
  s.created_at,
  s.updated_at
FROM sessions s
LEFT JOIN categories c ON s.category_id = c.id
LEFT JOIN cellules cel ON s.cellule_id = cel.id
LEFT JOIN patrouilles pat ON s.patrouille_id = pat.id
LEFT JOIN session_participants sp ON s.id = sp.session_id
GROUP BY s.id, c.id, cel.id, pat.id;

-- Vue pour les rapports avec infos complètes
CREATE OR REPLACE VIEW reports_complete_info AS
SELECT 
  ar.id,
  ar.code,
  ar.title_ar,
  ar.title_fr,
  ar.report_date,
  ar.location_ar,
  ar.location_fr,
  ar.positive_points_ar,
  ar.positive_points_fr,
  ar.negative_points_ar,
  ar.negative_points_fr,
  c.code as category_code,
  c.name_ar as category_name_ar,
  c.name_fr as category_name_fr,
  cel.code as cellule_code,
  cel.name_ar as cellule_name_ar,
  pat.number as patrouille_number,
  COUNT(DISTINCT CASE WHEN ra.attendance = 'present' THEN ra.user_id END) as present_count,
  COUNT(DISTINCT CASE WHEN ra.attendance = 'absent' THEN ra.user_id END) as absent_count,
  COUNT(DISTINCT CASE WHEN ra.attendance = 'excused' THEN ra.user_id END) as excused_count,
  ar.status,
  ar.created_at,
  ar.updated_at
FROM activity_reports ar
LEFT JOIN categories c ON ar.category_id = c.id
LEFT JOIN cellules cel ON ar.cellule_id = cel.id
LEFT JOIN patrouilles pat ON ar.patrouille_id = pat.id
LEFT JOIN report_attendees ra ON ar.id = ra.report_id
GROUP BY ar.id, c.id, cel.id, pat.id;

-- ============================================
-- 9. AMÉLIORATIONS APPORTÉES
-- ============================================
-- ✅ TIMESTAMP WITH TIME ZONE pour meilleure gestion des fuseaux horaires
-- ✅ CHECK constraints pour valider les valeurs de statut
-- ✅ ON DELETE CASCADE/RESTRICT/SET NULL pour intégrité référentielle
-- ✅ NOT NULL constraints où nécessaire
-- ✅ Indices supplémentaires pour status et created_at
-- ✅ Vues améliorées avec GROUP BY pour éviter les doublons de comptage
-- ✅ Colonnes patrouille_name dans les vues
-- ✅ Meilleure organisation et documentation
