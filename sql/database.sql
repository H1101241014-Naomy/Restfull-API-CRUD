CREATE DATABASE kampus;
USE kampus;

CREATE TABLE jurusan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama_jurusan VARCHAR(100)
);

CREATE TABLE mahasiswa (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100),
  jurusan VARCHAR(100),
  angkatan INT,
  id_jurusan INT,
  FOREIGN KEY (id_jurusan) REFERENCES jurusan(id)
);