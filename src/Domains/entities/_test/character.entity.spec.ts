import { Character } from '../character.entity';

describe('Character', () => {
  it('should create Character object correctly', () => {
    // Arrange
    const payload: object = {
      id: '4600c6bd-94e1-4387-a741-d3bafb33d721',
      name: 'Rhaen',
      age_label: '21 tahun',
      appearance: 'Mata hijau, kacamata',
      traits: 'Pendiam',
      personality: 'Introvert',
      background_story: 'Lahir di desa kecil',
      greeting: 'Hai',
      tags: 'introvert',
      avatar_url: '/avatars/rhaen.jpg',
      user_id: 'user-1',
      created_at: new Date('2026-01-01T00:00:00.000Z'),
    };

    // Action
    const character = new Character();
    Object.assign(character, payload);

    // Assert
    expect(character.id).toEqual('4600c6bd-94e1-4387-a741-d3bafb33d721');
    expect(character.name).toEqual('Rhaen');
    expect(character.age_label).toEqual('21 tahun');
    expect(character.appearance).toEqual('Mata hijau, kacamata');
    expect(character.traits).toEqual('Pendiam');
    expect(character.personality).toEqual('Introvert');
    expect(character.background_story).toEqual('Lahir di desa kecil');
    expect(character.greeting).toEqual('Hai');
    expect(character.tags).toEqual('introvert');
    expect(character.avatar_url).toEqual('/avatars/rhaen.jpg');
    expect(character.user_id).toEqual('user-1');
  });

  it('should declare every field as an own property before assignment', () => {
    // Action
    const character = new Character();

    // Assert
    expect(Object.keys(character)).toEqual([
      'id',
      'name',
      'age_label',
      'appearance',
      'traits',
      'personality',
      'background_story',
      'greeting',
      'tags',
      'avatar_url',
      'user_id',
      'created_at',
      'owner_name',
      'is_owner',
    ]);
  });

  it('should allow a system character with a null owner', () => {
    // Action
    const character = new Character();
    character.user_id = null;
    character.avatar_url = null;

    // Assert
    expect(character.user_id).toBeNull();
    expect(character.avatar_url).toBeNull();
  });

  it('should keep the optional owner_name and is_owner undefined by default', () => {
    // Action
    const character = new Character();

    // Assert
    expect(character.owner_name).toBeUndefined();
    expect(character.is_owner).toBeUndefined();
  });
});
