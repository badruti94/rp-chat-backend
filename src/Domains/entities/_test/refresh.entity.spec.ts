import { Refresh } from '../refresh.entity';

describe('Refresh', () => {
  it('should create Refresh object correctly', () => {
    // Arrange
    const payload: object = {
      refresh_token: 'refreshToken.aiu',
      user_id: 'user-1',
    };

    // Action
    const refresh = new Refresh();
    Object.assign(refresh, payload);

    // Assert
    expect(refresh.refresh_token).toEqual('refreshToken.aiu');
    expect(refresh.user_id).toEqual('user-1');
  });

  it('should declare every field as an own property before assignment', () => {
    // Action
    const refresh = new Refresh();

    // Assert
    expect(Object.keys(refresh)).toEqual([
      'refresh_token',
      'user_id',
      'created_at',
    ]);
  });

  it('should keep the optional created_at undefined when omitted', () => {
    // Action
    const refresh = new Refresh();

    // Assert
    expect(refresh.created_at).toBeUndefined();
  });
});
