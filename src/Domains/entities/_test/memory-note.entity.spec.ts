import { MemoryNote } from '../memory-note.entity';

describe('MemoryNote', () => {
  it('should create MemoryNote object correctly', () => {
    // Arrange
    const payload: object = {
      id: '4600c6bd-94e1-4387-a741-d3bafb33d721',
      character_id: 'character-1',
      chat_id: 'chat-1',
      content: 'Galuh introvert',
      created_at: new Date('2026-01-01T00:00:00.000Z'),
    };

    // Action
    const note = new MemoryNote();
    Object.assign(note, payload);

    // Assert
    expect(note.id).toEqual('4600c6bd-94e1-4387-a741-d3bafb33d721');
    expect(note.character_id).toEqual('character-1');
    expect(note.chat_id).toEqual('chat-1');
    expect(note.content).toEqual('Galuh introvert');
  });

  it('should declare every field as an own property before assignment', () => {
    // Action
    const note = new MemoryNote();

    // Assert
    expect(Object.keys(note)).toEqual([
      'id',
      'character_id',
      'chat_id',
      'content',
      'created_at',
    ]);
  });

  it('should allow a note scoped to a character with a null chat', () => {
    // Action
    const note = new MemoryNote();
    note.chat_id = null;

    // Assert
    expect(note.chat_id).toBeNull();
  });
});
