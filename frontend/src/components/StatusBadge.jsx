import React from "react";

const STATUS_STYLES = {
  "Order Received": "bg-blue-100 text-blue-700",
  "In Kitchen": "bg-amber-100 text-amber-700",
  "Sent to Delivery": "bg-purple-100 text-purple-700",
  "Delivered": "bg-green-100 text-green-700",
  "Cancelled": "bg-red-100 text-red-700",
};

const StatusBadge = ({ status }) => (
  <span className={`badge ${STATUS_STYLES[status] || "bg-gray-100 text-gray-700"}`}>{status}</span>
);

export default StatusBadge;
