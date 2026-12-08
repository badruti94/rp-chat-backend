import { Chat } from '../chat.entity';

describe('Chat', () => {
  it('should create Chat object correctly', () => {
    // Arrange
    const payload: object = {
      id: '4600c6bd-94e1-4387-a741-d3bafb33d721',
      character_id: 'character-1',
      user_id: 'user-1',
      title: 'Obrolan pertama',
      created_at: new Date('2026-01-01T00:00:00.000Z'),
      updated_at: new Date('2026-01-01T00:00:00.000Z'),
    };

    // Action
    const chat = new Chat();
    Object.assign(chat, payload);

    // Assert
    expect(chat.id).toEqual('4600c6bd-94e1-4387-a741-d3bafb33d721');
    expect(chat.character_id).toEqual('character-1');
    expect(chat.user_id).toEqual('user-1');
    expect(chat.title).toEqual('Obrolan pertama');
  });

  it('should declare every field as an own property before assignment', () => {
    // Action
    const chat = new Chat();

    // Assert
    expect(Object.keys(chat)).toEqual([
      'id',
      'character_id',
      'user_id',
      'title',
      'created_at',
      'updated_at',
    ]);
  });

  it('should allow a legacy chat with a null owner', () => {
    // Action
    const chat = new Chat();
    chat.user_id = null;

    // Assert
    expect(chat.user_id).toBeNull();
  });
});
