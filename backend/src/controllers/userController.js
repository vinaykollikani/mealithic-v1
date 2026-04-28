const supabase = require("../config/supabase");

const getUserProfile = async (req, res) => {
  try {
    // TEMP: until auth middleware is properly wired
    const userId = req.user?.id;

    // 👉 fallback to avoid crashes
    if (!userId) {
      return res.status(200).json({
        success: true,
        data: {
          id: "guest",
          full_name: "Guest User",
          email: "guest@example.com",
          conditions: []
        }
      });
    }

    const { data, error } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", userId)
      .single();

    if (error) {
      console.error("Supabase error:", error);
      throw error;
    }

    return res.json({
      success: true,
      data
    });

  } catch (err) {
    console.error("User profile error:", err);

    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};

module.exports = {
  getUserProfile
};