CREATE DATABASE IF NOT EXISTS electracast_admin;
USE electracast_admin;

CREATE TABLE IF NOT EXISTS Users (
  id INTEGER PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  handle VARCHAR(255),
  avatar VARCHAR(255) DEFAULT 'https://ui-avatars.com/api/?background=random',
  location VARCHAR(255),
  lastActive DATETIME,
  status ENUM('Active', 'Suspended', 'Blocked') DEFAULT 'Active',
  type ENUM('listener', 'podcaster') NOT NULL,
  shows_count INTEGER DEFAULT 0,
  plays_count INTEGER DEFAULT 0,
  following_count INTEGER DEFAULT 0,
  playlists_count INTEGER DEFAULT 0,
  joinedDate DATE,
  createdAt DATETIME NOT NULL,
  updatedAt DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS SystemLogs (
  id INTEGER PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  description VARCHAR(255),
  type VARCHAR(255) DEFAULT 'Info',
  source VARCHAR(255),
  timestamp DATETIME,
  createdAt DATETIME NOT NULL,
  updatedAt DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS PendingPosts (
  id INTEGER PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  platform VARCHAR(255) NOT NULL,
  scheduledDate DATETIME NOT NULL,
  status ENUM('Pending', 'Approved', 'Rejected') DEFAULT 'Pending',
  createdAt DATETIME NOT NULL,
  updatedAt DATETIME NOT NULL
);
