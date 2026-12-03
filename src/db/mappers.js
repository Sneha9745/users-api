export function mapUserFromDb(row) {
  if (!row) return null;

  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    phone: row.phone,
    dateOfBirth: row.date_of_birth,
    address: row.address,
    role: row.role,
    passwordHash: row.password_hash,
    githubId: row.github_id,
    avatar: row.avatar ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapUserToDb(data) {
  return {
    first_name: data.firstName,
    last_name: data.lastName,
    email: data.email?.toLowerCase(),
    phone: data.phone ?? null,
    date_of_birth: data.dateOfBirth ?? null,
    address: data.address ?? null,
    role: data.role ?? 'customer',
    password_hash: data.passwordHash ?? null,
    github_id: data.githubId ?? null,
    avatar: data.avatar ?? null,
  };
}
