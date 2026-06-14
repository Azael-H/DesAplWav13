import fs from "fs";
import path from "path";

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  createdAt: string;
}

// En Vercel el filesystem es de solo lectura; usamos /tmp para escritura.
// En local usamos la carpeta data/ del proyecto.
const DB_PATH =
  process.env.NODE_ENV === "production"
    ? "/tmp/users.json"
    : path.join(process.cwd(), "data", "users.json");

export function getUsers(): User[] {
  try {
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    return JSON.parse(raw) as User[];
  } catch {
    return [];
  }
}

export function saveUsers(users: User[]): void {
  fs.writeFileSync(DB_PATH, JSON.stringify(users, null, 2), "utf-8");
}

export function findUserByEmail(email: string): User | undefined {
  return getUsers().find((u) => u.email === email);
}

export function createUser(user: Omit<User, "id" | "createdAt">): User {
  const users = getUsers();
  const newUser: User = {
    ...user,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  users.push(newUser);
  saveUsers(users);
  return newUser;
}
