import React, { useState, useEffect } from "react";
import "../pages.css";
import Mainprofile from "./Mainprofile/Mainprofile";
import { useUserAuth } from "../../context/UserAuthContext";

const Profile = () => {
  const { user } = useUserAuth();
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    JSON.parse(localStorage.getItem("notificationsEnabled")) || false
  );

  useEffect(() => {
    localStorage.setItem("notificationsEnabled", notificationsEnabled);
  }, [notificationsEnabled]);

  const handleToggleNotifications = () => {
    if (!notificationsEnabled) {
      Notification.requestPermission().then((permission) => {
        if (permission === "granted") {
          alert("Notifications enabled!");
          setNotificationsEnabled(true);
        } else {
          alert("You denied notifications!");
        }
      });
    } else {
      alert("Notifications disabled!");
      setNotificationsEnabled(false);
    }
  };

  return (
    <div className="profilePage">
      <div className="notification-toggle">
        <button onClick={handleToggleNotifications} className="toggle-btn">
          {notificationsEnabled ? "Disable Notifications" : "Enable Notifications"}
        </button>
      </div>

      <Mainprofile user={user} />
    </div>
  );
};

export default Profile;
