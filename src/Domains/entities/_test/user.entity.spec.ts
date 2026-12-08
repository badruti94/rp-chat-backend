import { User } from '../user.entity';

describe('User', () => {
  it('should create User object correctly', () => {
    // Arrange
    const payload: object = {
      id: '4600c6bd-94e1-4387-a741-d3bafb33d721',
      name: 'Galuh',
      email: 'galuh@test.id',
      password: 'password1',
      role: 'user',
      created_at: new Date('2026-01-01T00:00:00.000Z'),
    };

    // Action
    const user = new User();
    Object.assign(user, payload);

    // Assert
    expect(user.id).toEqual('4600c6bd-94e1-4387-a741-d3bafb33d721');
    expect(user.name).toEqual('Galuh');
    expect(user.email).toEqual('galuh@test.id');
    expect(user.password).toEqual('password1');
    expect(user.role).toEqual('user');
  });

  it('should declare every field as an own property before assignment', () => {
    // Action
    const user = new User();

    // Assert
    expect(Object.keys(user)).toEqual([
      'id',
      'name',
      'email',
      'password',
      'role',
      'created_at',
    ]);
  });

  it('should not default the role field to any value', () => {
    // Action
    const user = new User();

    // Assert
    expect(user.role).toBeUndefined();
    expect(user.password).toBeUndefined();
  });
});
