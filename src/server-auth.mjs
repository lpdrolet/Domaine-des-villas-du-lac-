// Both checks are server-side. The verified Identity email must match the owner.
export function isAllowedAdmin(user,allowedEmails){
 const owner="lpdrolet@gmail.com";
 return !!user && Array.isArray(user.roles) && user.roles.includes("admin") && String(user.email||"").trim().toLowerCase()===owner;
}
