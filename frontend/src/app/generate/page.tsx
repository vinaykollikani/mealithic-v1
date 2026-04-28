"use client";

import { useEffect, useState } from "react";
import { getMealPlan } from "@/services/api";

export default function GeneratePage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const generate = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await getMealPlan();
      setData(res);

    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6">

      <button
        onClick={generate}
        className="bg-green-700 text-white px-6 py-2 rounded"
      >
        Generate Plan
      </button>

      {loading && <p className="mt-4">Generating meal plan...</p>}

      {error && <p className="text-red-500 mt-4">{error}</p>}

      {data && (
        <div className="mt-6">
          <h2 className="text-xl font-bold mb-4">Meal Plan</h2>

          {Object.entries(data.meals).map(([mealType, meal]: any) => (
            <div key={mealType} className="mb-6">
              <h3 className="font-semibold capitalize">{mealType}</h3>

              <ul className="list-disc ml-6">
                {meal.map((item: any) => (
                  <li key={item.food_id}>{item.name}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}