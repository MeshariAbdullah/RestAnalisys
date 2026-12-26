import React from "react";
import { AlertCircle } from "lucide-react";

export default function QueryError({ message }: { message?: string }) {
  return (
    <div className="flex items-center gap-3 text-red-700 bg-red-50 border border-red-200 rounded-lg p-4">
      <AlertCircle className="w-5 h-5 shrink-0" />
      <p className="text-sm">{message ?? "Something went wrong. Please try again later."}</p>
    </div>
  );
}
