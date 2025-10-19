import React from "react";
import "../css/alert.css"; // Ensure this CSS file exists

const Alert = ({ message, type = "info", onClose }) => {
  return (
    <div className={`alert ${type}`}>
      <div className="alert-content">
        <p>{message}</p>
        {onClose && (
          <button className="alert-close" onClick={onClose}>
            &times;
          </button>
        )}
      </div>
    </div>
  );
};

export default Alert;