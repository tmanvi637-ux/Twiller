import React, { useState } from "react";
import "./Tweetbox.css";
import { Avatar, Button } from "@mui/material";
import AddPhotoAlternateOutlinedIcon from "@mui/icons-material/AddPhotoAlternateOutlined";
import MicIcon from "@mui/icons-material/Mic";
import axios from "axios";
import { useUserAuth } from "../../../context/UserAuthContext";
import useLoggedinuser from "../../../hooks/useLoggedinuser";

const Tweetbox = () => {
  const [post, setPost] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [audioFile, setAudioFile] = useState(null);
  const [audioUrl, setAudioUrl] = useState("");
  const [otp, setOtp] = useState("");
  const [otpVerified, setOtpVerified] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const { user } = useUserAuth();
  const [loggedInUser] = useLoggedinuser();
  const email = user?.email;
  const userProfilePic = loggedInUser[0]?.profileImage || user?.photoURL;

  // 🔹 Upload Image
  const handleUploadImage = async (e) => {
    try {
      setIsLoading(true);
      const image = e.target.files[0];
      if (!image) return;

      const formData = new FormData();
      formData.set("image", image);

      const res = await axios.post(
        "https://api.imgbb.com/1/upload?key=b0ea2f6cc0f276633b2a8a86d2c43335",
        formData
      );

      setImageUrl(res.data.data.display_url);
    } catch (error) {
      console.error("Image upload failed:", error);
      alert("Image upload failed. Try again!");
    } finally {
      setIsLoading(false);
    }
  };

  // 🎤 Upload Audio with size + duration limit
  const handleAudioUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const fileSizeMB = file.size / (1024 * 1024);
    if (fileSizeMB > 100) {
      alert("Audio file must be less than 100 MB!");
      return;
    }

    const audio = new Audio(URL.createObjectURL(file));
    audio.onloadedmetadata = () => {
      if (audio.duration > 300) {
        alert("Audio must be less than 5 minutes!");
        return;
      }
      setAudioFile(file);
      alert("Audio file ready for upload!");
    };
  };

  // ⏰ Check allowed upload time (2–7 PM IST)
  const isAllowedTime = () => {
    const now = new Date();
    const utc = now.getTime() + now.getTimezoneOffset() * 60000;
    const ist = new Date(utc + 5.5 * 60 * 60 * 1000);
    const hour = ist.getHours();
    return hour >= 14 && hour < 19;
  };

  // 📩 OTP send & verify mock (backend APIs should exist)
  const handleSendOTP = async () => {
    const res = await fetch("http://localhost:5000/send-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (data.success) alert("OTP sent to your email!");
  };

  const handleVerifyOTP = async () => {
    const res = await fetch("http://localhost:5000/verify-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ otp }),
    });
    const data = await res.json();
    if (data.success) {
      setOtpVerified(true);
      alert("OTP verified successfully!");
    } else {
      alert("Invalid OTP. Try again.");
    }
  };

  // 🐦 Handle Tweet Submission
  const handleTweet = async (e) => {
    e.preventDefault();

    try {
      let name = "";
      let username = "";

      if (user?.providerData[0]?.providerId === "password") {
        const res = await fetch(
          `http://localhost:5000/loggedinuser?email=${email}`
        );
        const data = await res.json();
        name = data[0]?.name;
        username = data[0]?.username;
      } else {
        name = user?.displayName;
        username = email?.split("@")[0];
      }

      if (!name || !username) {
        alert("User information not found!");
        return;
      }

      let finalAudioUrl = "";
      if (audioFile) {
        if (!isAllowedTime()) {
          alert("Audio uploads are allowed only between 2 PM and 7 PM IST!");
          return;
        }
        if (!otpVerified) {
          alert("Please verify OTP before uploading audio!");
          return;
        }

        const formData = new FormData();
        formData.append("file", audioFile);
        formData.append("upload_preset", "your_upload_preset");

        const res = await fetch(
          "https://api.cloudinary.com/v1_1/<your_cloud_name>/upload",
          { method: "POST", body: formData }
        );
        const data = await res.json();
        finalAudioUrl = data.secure_url;
        setAudioUrl(finalAudioUrl);
      }

      // 🗂 Prepare post
      const userPost = {
        profilephoto: userProfilePic,
        post,
        photo: imageUrl,
        audio: finalAudioUrl,
        username,
        name,
        email,
      };

      // Save post
      await fetch("http://localhost:5000/post", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(userPost),
      });

      // 🔔 Notification if tweet contains cricket/science
      const notificationsEnabled =
        JSON.parse(localStorage.getItem("notificationsEnabled")) || false;

      if (
        notificationsEnabled &&
        (post.toLowerCase().includes("cricket") ||
          post.toLowerCase().includes("science"))
      ) {
        const showNotification = () => {
          new Notification("New Tweet Alert 🐦", {
            body: `${name}: ${post}`,
            icon: userProfilePic || "/favicon.ico",
          });
        };

        const saved =
          JSON.parse(localStorage.getItem("notifications")) || [];
        saved.push({ name, message: post, time: new Date().toISOString() });
        localStorage.setItem("notifications", JSON.stringify(saved));

        if (Notification.permission === "granted") showNotification();
        else if (Notification.permission !== "denied") {
          const permission = await Notification.requestPermission();
          if (permission === "granted") showNotification();
        }
      }

      // ✅ Reset form
      setPost("");
      setImageUrl("");
      setAudioFile(null);
      setOtp("");
      setOtpVerified(false);
    } catch (error) {
      console.error("Tweet failed:", error);
      alert("Something went wrong while tweeting!");
    }
  };

  return (
    <div className="tweetBox">
      <form onSubmit={handleTweet}>
        <div className="tweetBox__input">
          <Avatar src={userProfilePic} />
          <input
            type="text"
            placeholder="What's happening?"
            onChange={(e) => setPost(e.target.value)}
            value={post}
            required
          />
        </div>

        <div className="imageIcon_tweetButton">
          {/* 📷 Image Upload */}
          <label htmlFor="image" className="imageIcon">
            {isLoading ? (
              <p>Uploading...</p>
            ) : (
              <p>
                {imageUrl ? "✅ Image Uploaded" : <AddPhotoAlternateOutlinedIcon />}
              </p>
            )}
          </label>
          <input
            type="file"
            id="image"
            className="imageInput"
            onChange={handleUploadImage}
          />

          {/* 🎤 Audio Upload */}
          <label htmlFor="audio" className="imageIcon">
            <MicIcon />
          </label>
          <input
            type="file"
            id="audio"
            accept="audio/*"
            className="imageInput"
            onChange={handleAudioUpload}
          />

          <Button
            className="tweetBox__tweetButton"
            type="submit"
            disabled={isLoading}
          >
            Tweet
          </Button>
        </div>

        {/* 🔐 OTP Section */}
        <div className="otp-section">
          <button
            type="button"
            className="otp-btn"
            onClick={handleSendOTP}
          >
            Send OTP
          </button>
          <input
            type="text"
            placeholder="Enter OTP"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
          />
          <button
            type="button"
            className="otp-btn verify"
            onClick={handleVerifyOTP}
          >
            Verify
          </button>
        </div>
      </form>
    </div>
  );
};

export default Tweetbox;
