export default function adminAuth(req, res, next) {
  const expectedToken = process.env.ADMIN_TOKEN;
  const providedToken = req.header("x-admin-token");

  if (!expectedToken) {
    return res
      .status(500)
      .json({ message: "ADMIN_TOKEN not configured on server." });
  }
  if (!providedToken || providedToken !== expectedToken) {
    return res
      .status(401)
      .json({ message: "Unauthorized: Invalid admin token." });
  }
  next();
}
