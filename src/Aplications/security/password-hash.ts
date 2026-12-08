export abstract class PasswordHash {
  abstract hash(password: string, saltRound?: number): string;
  abstract compare(password: string, hashPassword: string): void;
}
