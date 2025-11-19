import React, { useEffect, useState } from "react";
import "../pages.css";

const Notification = () => {
  const [notifications, setNotifications] = useState(
    JSON.parse(localStorage.getItem("notifications")) || []
  );

  useEffect(() => {
    // Update notifications if localStorage changes
    const handleStorageChange = () => {
      setNotifications(JSON.parse(localStorage.getItem("notifications")) || []);
    };
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  return (
    <div className="page">
      <h2 className="pageTitle">Notifications 🔔</h2>

      {/* 🧹 Clear All Button */}
      {notifications.length > 0 && (
        <button
          className="clearBtn"
          onClick={() => {
            localStorage.removeItem("notifications");
            setNotifications([]);
          }}
        >
          Clear All
        </button>
      )}

      {/* Notification List */}
      {notifications.length === 0 ? (
        <p>No notifications yet. Try tweeting about Cricket 🏏 or Science 🔬!</p>
      ) : (
        <ul className="notificationList">
          {notifications.map((note, index) => (
            <li key={index} className="notificationItem">
              <strong>{note.name}</strong>: {note.message}
              <span className="time">
                {new Date(note.time).toLocaleString()}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Notification;
