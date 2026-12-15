import { Router } from "express";
import bcrypt from "bcryptjs";
import { pool } from "../../config/database.js";

const router = Router();

// Login
router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const [rows] = await pool.execute<any[]>(
      `SELECT id, email, password_hash, is_active
       FROM admin_users
       WHERE email = ?
       LIMIT 1`,
      [email.trim().toLowerCase()]
    );

    const manager = rows[0];

    if (
      !manager ||
      !manager.is_active ||
      !(await bcrypt.compare(password, manager.password_hash))
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Regenerate session ID after successful login.
    req.session.regenerate((error) => {
      if (error) return next(error);

      req.session.adminUserId = manager.id;
      req.session.adminEmail = manager.email;

      req.session.save((saveError) => {
        if (saveError) return next(saveError);

        return res.json({
          success: true,
          message: "Login successful",
          manager: {
            id: manager.id,
            email: manager.email,
          },
        });
      });
    });
  } catch (error) {
    next(error);
  }
});

// Check current login
router.get("/me", (req, res) => {
  if (!req.session.adminUserId) {
    return res.status(401).json({
      success: false,
      message: "Not logged in",
    });
  }

  res.json({
    success: true,
    manager: {
      id: req.session.adminUserId,
      email: req.session.adminEmail,
    },
  });
});

// Logout
router.post("/logout", (req, res, next) => {
  req.session.destroy((error) => {
    if (error) return next(error);

    res.clearCookie("redspider_manager_session", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });

    res.json({
      success: true,
      message: "Logged out successfully",
    });
  });
});

export default router;