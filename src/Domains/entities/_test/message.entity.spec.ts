import { Message } from '../message.entity';

describe('Message', () => {
  it('should create Message object correctly', () => {
    // Arrange
    const payload: object = {
      id: '4600c6bd-94e1-4387-a741-d3bafb33d721',
      chat_id: 'chat-1',
      role: 'assistant',
      content: 'Hai, apa kabar?',
      kind: 'text',
      created_at: new Date('2026-01-01T00:00:00.000Z'),
    };

    // Action
    const message = new Message();
    Object.assign(message, payload);

    // Assert
    expect(message.id).toEqual('4600c6bd-94e1-4387-a741-d3bafb33d721');
    expect(message.chat_id).toEqual('chat-1');
    expect(message.role).toEqual('assistant');
    expect(message.content).toEqual('Hai, apa kabar?');
    expect(message.kind).toEqual('text');
  });

  it('should declare every field as an own property before assignment', () => {
    // Action
    const message = new Message();

    // Assert
    expect(Object.keys(message)).toEqual([
      'id',
      'chat_id',
      'role',
      'content',
      'kind',
      'created_at',
    ]);
  });

  it('should keep the role and kind undefined by default', () => {
    // Action
    const message = new Message();

    // Assert
    expect(message.role).toBeUndefined();
    expect(message.kind).toBeUndefined();
  });
});
