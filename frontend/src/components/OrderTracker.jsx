import React from "react";

const STEPS = ["Order Received", "In Kitchen", "Sent to Delivery", "Delivered"];

// Horizontal progress tracker for the 3(+1) stage order lifecycle required:
// Order Received -> In Kitchen -> Sent to Delivery (-> Delivered)
const OrderTracker = ({ status }) => {
  const isCancelled = status === "Cancelled";
  const currentIndex = STEPS.indexOf(status);

  if (isCancelled) {
    return <div className="badge bg-red-100 text-red-700">Order Cancelled</div>;
  }

  return (
    <div className="flex items-center w-full">
      {STEPS.map((step, i) => {
        const reached = i <= currentIndex;
        return (
          <React.Fragment key={step}>
            <div className="flex flex-col items-center gap-1 min-w-[80px]">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                  reached ? "bg-tomato text-white" : "bg-gray-200 text-gray-500"
                }`}
              >
                {i + 1}
              </div>
              <span className={`text-[11px] text-center ${reached ? "text-gray-800 font-medium" : "text-gray-400"}`}>
                {step}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`flex-1 h-0.5 ${i < currentIndex ? "bg-tomato" : "bg-gray-200"}`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

export default OrderTracker;
