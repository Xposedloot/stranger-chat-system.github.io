<?php
// db.php

// Enable error reporting for debugging
error_reporting(E_ALL);
ini_set('display_errors', 1);

try {
    // Create (or open) the SQLite database file
    $db = new PDO('sqlite:database.sqlite');
    
    // Set error mode to exceptions
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // Create 'users' table if it doesn't exist
    // status: 'waiting', 'matched', 'disconnected'
    $db->exec("CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT,
        last_active INTEGER,
        status TEXT DEFAULT 'waiting'
    )");

    // Migration: Check if 'username' column exists, if not add it
    $columns = $db->query("PRAGMA table_info(users)")->fetchAll(PDO::FETCH_COLUMN, 1);
    if (!in_array('username', $columns)) {
        $db->exec("ALTER TABLE users ADD COLUMN username TEXT");
    }

    // Create 'matches' table
    $db->exec("CREATE TABLE IF NOT EXISTS matches (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user1_id INTEGER,
        user2_id INTEGER,
        created_at INTEGER
    )");

    // Create 'signals' table for WebRTC signaling data
    // type: 'offer', 'answer', 'candidate'
    $db->exec("CREATE TABLE IF NOT EXISTS signals (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sender_id INTEGER,
        receiver_id INTEGER,
        type TEXT,
        data TEXT,
        created_at INTEGER
    )");

} catch (PDOException $e) {
    die("Database Error: " . $e->getMessage());
}
?>
