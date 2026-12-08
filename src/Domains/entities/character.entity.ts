export class Character {
  public readonly id: string;
  name: string;
  age_label: string;
  appearance: string;
  traits: string;
  personality: string;
  background_story: string;
  greeting: string;
  tags: string;
  avatar_url: string | null;
  user_id: string | null;
  created_at: Date;
  owner_name?: string | null;
  is_owner?: boolean;
}
