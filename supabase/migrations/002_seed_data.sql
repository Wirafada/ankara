
INSERT INTO regions (id, name, bps_code, level, parent_id, centroid_lat, centroid_lng, is_mvp, population) VALUES
('kalimantan-tengah', 'Kalimantan Tengah', '62', 'province', NULL, -1.6814, 113.3823, TRUE, 2669969),
('dki-jakarta', 'DKI Jakarta', '31', 'province', NULL, -6.2088, 106.8456, TRUE, 10562088),
('jawa-barat', 'Jawa Barat', '32', 'province', NULL, -6.9147, 107.6098, TRUE, 48037827);


INSERT INTO regions (id, name, bps_code, level, parent_id, is_mvp) VALUES
('aceh', 'Aceh', '11', 'province', NULL, FALSE),
('sumatera-utara', 'Sumatera Utara', '12', 'province', NULL, FALSE),
('sumatera-barat', 'Sumatera Barat', '13', 'province', NULL, FALSE),
('riau', 'Riau', '14', 'province', NULL, FALSE),
('jambi', 'Jambi', '15', 'province', NULL, FALSE),
('sumatera-selatan', 'Sumatera Selatan', '16', 'province', NULL, FALSE),
('bengkulu', 'Bengkulu', '17', 'province', NULL, FALSE),
('lampung', 'Lampung', '18', 'province', NULL, FALSE),
('kepulauan-bangka-belitung', 'Kepulauan Bangka Belitung', '19', 'province', NULL, FALSE),
('kepulauan-riau', 'Kepulauan Riau', '21', 'province', NULL, FALSE),
('banten', 'Banten', '36', 'province', NULL, FALSE),
('jawa-tengah', 'Jawa Tengah', '33', 'province', NULL, FALSE),
('di-yogyakarta', 'DI Yogyakarta', '34', 'province', NULL, FALSE),
('jawa-timur', 'Jawa Timur', '35', 'province', NULL, FALSE),
('bali', 'Bali', '51', 'province', NULL, FALSE),
('nusa-tenggara-barat', 'Nusa Tenggara Barat', '52', 'province', NULL, FALSE),
('nusa-tenggara-timur', 'Nusa Tenggara Timur', '53', 'province', NULL, FALSE),
('kalimantan-barat', 'Kalimantan Barat', '61', 'province', NULL, FALSE),
('kalimantan-selatan', 'Kalimantan Selatan', '63', 'province', NULL, FALSE),
('kalimantan-timur', 'Kalimantan Timur', '64', 'province', NULL, FALSE),
('kalimantan-utara', 'Kalimantan Utara', '65', 'province', NULL, FALSE),
('sulawesi-utara', 'Sulawesi Utara', '71', 'province', NULL, FALSE),
('sulawesi-tengah', 'Sulawesi Tengah', '72', 'province', NULL, FALSE),
('sulawesi-selatan', 'Sulawesi Selatan', '73', 'province', NULL, FALSE),
('sulawesi-tenggara', 'Sulawesi Tenggara', '74', 'province', NULL, FALSE),
('gorontalo', 'Gorontalo', '75', 'province', NULL, FALSE),
('sulawesi-barat', 'Sulawesi Barat', '76', 'province', NULL, FALSE),
('maluku', 'Maluku', '81', 'province', NULL, FALSE),
('maluku-utara', 'Maluku Utara', '82', 'province', NULL, FALSE),
('papua', 'Papua', '91', 'province', NULL, FALSE),
('papua-barat', 'Papua Barat', '92', 'province', NULL, FALSE),
('papua-selatan', 'Papua Selatan', '93', 'province', NULL, FALSE),
('papua-tengah', 'Papua Tengah', '94', 'province', NULL, FALSE),
('papua-pegunungan', 'Papua Pegunungan', '95', 'province', NULL, FALSE),
('papua-barat-daya', 'Papua Barat Daya', '96', 'province', NULL, FALSE);


INSERT INTO indicators (id, aspect, name, unit, higher_is_worse, critical_value) VALUES
('pm25', 'udara', 'Konsentrasi PM2.5', 'μg/m³', TRUE, 55.4),
('pm10', 'udara', 'Konsentrasi PM10', 'μg/m³', TRUE, 150),
('aqi', 'udara', 'Indeks Kualitas Udara (AQI)', 'AQI', TRUE, 150);


INSERT INTO indicators (id, aspect, name, unit, higher_is_worse, critical_value) VALUES
('hotspot_count', 'hutan_gambut', 'Jumlah Titik Api', 'titik', TRUE, 50),
('burned_area_ha', 'hutan_gambut', 'Luas Lahan Terbakar', 'ha', TRUE, 1000),
('deforestation_rate', 'hutan_gambut', 'Laju Deforestasi', 'ha/tahun', TRUE, 500),
('forest_cover_pct', 'hutan_gambut', 'Tutupan Hutan', '%', FALSE, 30);


INSERT INTO indicators (id, aspect, name, unit, higher_is_worse, critical_value) VALUES
('water_quality_index', 'air_laut', 'Indeks Kualitas Air', 'WQI', FALSE, 50),
('plastic_waste_ton', 'air_laut', 'Sampah Plastik Laut', 'ton', TRUE, 100),
('coral_health_pct', 'air_laut', 'Kesehatan Terumbu Karang', '%', FALSE, 40);


INSERT INTO indicators (id, aspect, name, unit, higher_is_worse, critical_value) VALUES
('endangered_species_count', 'satwa', 'Jumlah Spesies Terancam', 'spesies', TRUE, 10),
('wildlife_conflict_cases', 'satwa', 'Kasus Konflik Satwa-Manusia', 'kasus', TRUE, 20),
('biodiversity_index', 'satwa', 'Indeks Keanekaragaman Hayati', 'indeks', FALSE, 0.5);


INSERT INTO indicators (id, aspect, name, unit, higher_is_worse, critical_value) VALUES
('env_awareness_pct', 'sosial', 'Kesadaran Lingkungan Masyarakat', '%', FALSE, 50),
('green_space_pct', 'sosial', 'Ruang Terbuka Hijau', '%', FALSE, 10),
('env_complaint_count', 'sosial', 'Pengaduan Lingkungan', 'pengaduan', TRUE, 50);


INSERT INTO indicators (id, aspect, name, unit, higher_is_worse, critical_value) VALUES
('green_economy_pct', 'ekonomi', 'Kontribusi Ekonomi Hijau', '%', FALSE, 10),
('eco_tourism_growth', 'ekonomi', 'Pertumbuhan Ekowisata', '%', FALSE, 5);

INSERT INTO weights (region_id, aspect, weight) VALUES
('kalimantan-tengah', 'udara', 0.1667),
('kalimantan-tengah', 'hutan_gambut', 0.1667),
('kalimantan-tengah', 'air_laut', 0.1667),
('kalimantan-tengah', 'satwa', 0.1667),
('kalimantan-tengah', 'sosial', 0.1667),
('kalimantan-tengah', 'ekonomi', 0.1667),

('dki-jakarta', 'udara', 0.1667),
('dki-jakarta', 'hutan_gambut', 0.1667),
('dki-jakarta', 'air_laut', 0.1667),
('dki-jakarta', 'satwa', 0.1667),
('dki-jakarta', 'sosial', 0.1667),
('dki-jakarta', 'ekonomi', 0.1667),

('jawa-barat', 'udara', 0.1667),
('jawa-barat', 'hutan_gambut', 0.1667),
('jawa-barat', 'air_laut', 0.1667),
('jawa-barat', 'satwa', 0.1667),
('jawa-barat', 'sosial', 0.1667),
('jawa-barat', 'ekonomi', 0.1667);

INSERT INTO sources (url, domain, title, publisher, kind, published_at) VALUES
('https://www.bmkg.go.id', 'bmkg.go.id', 'BMKG - Badan Meteorologi, Klimatologi, dan Geofisika', 'BMKG', 'official', NOW()),
('https://ispu.menlhk.go.id', 'ispu.menlhk.go.id', 'Indeks Standar Pencemar Udara (ISPU)', 'Kementerian LHK', 'official', NOW()),
('https://firms.modaps.eosdis.nasa.gov', 'firms.modaps.eosdis.nasa.gov', 'NASA FIRMS - Fire Information for Resource Management System', 'NASA', 'official', NOW()),
('https://www.kompas.com', 'kompas.com', 'Kompas.com', 'Kompas Gramedia', 'media', NOW()),
('https://www.tempo.co', 'tempo.co', 'Tempo.co', 'Tempo Media', 'media', NOW()),
('https://turnbackhoax.id', 'turnbackhoax.id', 'TurnBackHoax - Fact Checking', 'Mafindo', 'factcheck', NOW());
