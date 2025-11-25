<?php
// signaling.php
header('Content-Type: application/json');
require 'db.php';

$action = $_POST['action'] ?? '';
$user_id = $_POST['user_id'] ?? null;

// Helper to update last active timestamp
function updateHeartbeat($db, $id)
{
    if ($id) {
        $stmt = $db->prepare("UPDATE users SET last_active = ? WHERE id = ?");
        $stmt->execute([time(), $id]);
    }
}

try {
    if ($action === 'register') {
        // Create a new user
        $username = $_POST['username'] ?? 'Stranger';
        $stmt = $db->prepare("INSERT INTO users (username, last_active, status) VALUES (?, ?, 'waiting')");
        $stmt->execute([$username, time()]);
        
        // Get online count (exclude disconnected)
        $stmt = $db->query("SELECT COUNT(*) FROM users WHERE last_active > " . (time() - 30) . " AND status != 'disconnected'");
        $count = $stmt->fetchColumn();
        
        echo json_encode(['status' => 'success', 'user_id' => $db->lastInsertId(), 'online_count' => $count]);
    } elseif ($action === 'join_pool') {
        // Reuse existing user
        $username = $_POST['username'] ?? 'Stranger';
        
        // Update user status to waiting
        $stmt = $db->prepare("UPDATE users SET status = 'waiting', last_active = ?, username = ? WHERE id = ?");
        $stmt->execute([time(), $username, $user_id]);
        
        // Get online count
        $stmt = $db->query("SELECT COUNT(*) FROM users WHERE last_active > " . (time() - 30) . " AND status != 'disconnected'");
        $count = $stmt->fetchColumn();
        
        echo json_encode(['status' => 'success', 'online_count' => $count]);
    } elseif ($action === 'find_match') {
        updateHeartbeat($db, $user_id);

        // Check if we are already matched
        $stmt = $db->prepare("SELECT * FROM matches WHERE user1_id = ? OR user2_id = ?");
        $stmt->execute([$user_id, $user_id]);
        $existingMatch = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($existingMatch) {
            $peerId = ($existingMatch['user1_id'] == $user_id) ? $existingMatch['user2_id'] : $existingMatch['user1_id'];
            
            // Get peer username
            $stmt = $db->prepare("SELECT username FROM users WHERE id = ?");
            $stmt->execute([$peerId]);
            $peerUsername = $stmt->fetchColumn();

            echo json_encode([
                'status' => 'matched', 
                'peer_id' => $peerId, 
                'peer_username' => $peerUsername,
                'initiator' => ($existingMatch['user1_id'] == $user_id)
            ]);
            exit;
        }

        // Look for a waiting user who is active in the last 10 seconds and NOT me
        $stmt = $db->prepare("SELECT * FROM users WHERE status = 'waiting' AND id != ? AND last_active > ? LIMIT 1");
        $stmt->execute([$user_id, time() - 10]);
        $peer = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($peer) {
            // Found a match!
            $db->beginTransaction();

            // Create match record
            $stmt = $db->prepare("INSERT INTO matches (user1_id, user2_id, created_at) VALUES (?, ?, ?)");
            $stmt->execute([$user_id, $peer['id'], time()]);

            // Update statuses
            $stmt = $db->prepare("UPDATE users SET status = 'matched' WHERE id = ? OR id = ?");
            $stmt->execute([$user_id, $peer['id']]);

            $db->commit();

            echo json_encode([
                'status' => 'matched', 
                'peer_id' => $peer['id'], 
                'peer_username' => $peer['username'],
                'initiator' => true
            ]);
        } else {
            echo json_encode(['status' => 'waiting']);
        }
    } elseif ($action === 'send_signal') {
        updateHeartbeat($db, $user_id);
        $receiver_id = $_POST['receiver_id'];
        $type = $_POST['type'];
        $data = $_POST['data']; // JSON string of the signal data

        $stmt = $db->prepare("INSERT INTO signals (sender_id, receiver_id, type, data, created_at) VALUES (?, ?, ?, ?, ?)");
        $stmt->execute([$user_id, $receiver_id, $type, $data, time()]);

        echo json_encode(['status' => 'sent']);
    } elseif ($action === 'get_signals') {
        updateHeartbeat($db, $user_id);

        // Get signals sent TO me
        $stmt = $db->prepare("SELECT * FROM signals WHERE receiver_id = ?");
        $stmt->execute([$user_id]);
        $signals = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Delete signals after reading them to avoid processing twice
        if (!empty($signals)) {
            $ids = array_column($signals, 'id');
            $placeholders = implode(',', array_fill(0, count($ids), '?'));
            $stmt = $db->prepare("DELETE FROM signals WHERE id IN ($placeholders)");
            $stmt->execute($ids);
        }

        echo json_encode(['status' => 'success', 'signals' => $signals]);
    } elseif ($action === 'disconnect') {
        // Remove matches and reset user
        $stmt = $db->prepare("DELETE FROM matches WHERE user1_id = ? OR user2_id = ?");
        $stmt->execute([$user_id, $user_id]);

        $stmt = $db->prepare("UPDATE users SET status = 'disconnected' WHERE id = ?");
        $stmt->execute([$user_id]);

        echo json_encode(['status' => 'disconnected']);
    } elseif ($action === 'get_stats') {
        // Count users active in the last 30 seconds AND not disconnected
        $stmt = $db->query("SELECT COUNT(*) FROM users WHERE last_active > " . (time() - 30) . " AND status != 'disconnected'");
        $count = $stmt->fetchColumn();
        echo json_encode(['status' => 'success', 'online_count' => $count]);
    }

} catch (Exception $e) {
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
}
?>