import { BadRequestException } from '@nestjs/common';
import { ZodValidationPipe } from '../zod-validation.pipe';
import { IdParamsSchema } from 'src/Interfaces/validations';
import {
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyRegisterSchema,
} from 'src/Interfaces/validations/auth.validation';
import {
  createCharacterSchema,
  updateCharacterSchema,
} from 'src/Interfaces/validations/character.validation';
import {
  createChatSchema,
  createMessageSchema,
  imagePromptSchema,
  replyChatSchema,
} from 'src/Interfaces/validations/chat.validation';

type Result = Record<string, unknown>;

describe('ZodValidationPipe', () => {
  it('should return the parsed value for a valid id', () => {
    // Arrange
    const pipe = new ZodValidationPipe(IdParamsSchema);
    const id = '4600c6bd-94e1-4387-a741-d3bafb33d721';

    // Action
    const result: unknown = pipe.transform(id);

    // Assert
    expect(result).toEqual(id);
  });

  it('should reject a non uuid id', () => {
    // Arrange
    const pipe = new ZodValidationPipe(IdParamsSchema);

    // Action & Assert
    expect(() => {
      pipe.transform('not-a-uuid');
    }).toThrow(BadRequestException);
  });

  it('should reject an empty body for the register schema', () => {
    // Arrange
    const pipe = new ZodValidationPipe(registerSchema);

    // Action & Assert
    expect(() => {
      pipe.transform({});
    }).toThrow(BadRequestException);
  });

  it('should reject a password without a number for the register schema', () => {
    // Arrange
    const pipe = new ZodValidationPipe(registerSchema);

    // Action & Assert
    expect(() => {
      pipe.transform({
        name: 'Galuh',
        email: 'galuh@test.id',
        password: 'tanpaangka',
      });
    }).toThrow(BadRequestException);
  });

  it('should reject an invalid email for the login schema', () => {
    // Arrange
    const pipe = new ZodValidationPipe(loginSchema);

    // Action & Assert
    expect(() => {
      pipe.transform({ email: 'bukan-email', password: 'password1' });
    }).toThrow(BadRequestException);
  });

  it('should reject an OTP whose length is not six for verify register', () => {
    // Arrange
    const pipe = new ZodValidationPipe(verifyRegisterSchema);

    // Action & Assert
    expect(() => {
      pipe.transform({ email: 'galuh@test.id', otp: '123' });
    }).toThrow(BadRequestException);
  });

  it('should reject a short new password for reset password', () => {
    // Arrange
    const pipe = new ZodValidationPipe(resetPasswordSchema);

    // Action & Assert
    expect(() => {
      pipe.transform({
        email: 'galuh@test.id',
        otp: '432878',
        new_password: 'x1',
      });
    }).toThrow(BadRequestException);
  });

  it('should apply the defaults of the create character schema', () => {
    // Arrange
    const pipe = new ZodValidationPipe(createCharacterSchema);
    const body = {
      name: 'Rhaen',
      traits: 'a'.repeat(150),
      personality: 'b'.repeat(400),
      background_story: 'c'.repeat(400),
      greeting: 'Hai',
    };

    // Action
    const result = pipe.transform(body) as unknown as Result;

    // Assert
    expect(result.age_label).toEqual('21 tahun');
    expect(result.appearance).toEqual('');
    expect(result.tags).toEqual('');
  });

  it('should reject a create character body missing required fields', () => {
    // Arrange
    const pipe = new ZodValidationPipe(createCharacterSchema);

    // Action & Assert
    expect(() => {
      pipe.transform({ name: 'Rhaen' });
    }).toThrow(BadRequestException);
  });

  it('should reject an avatar_url with a javascript scheme', () => {
    // Arrange
    const pipe = new ZodValidationPipe(createCharacterSchema);
    const body = {
      name: 'Rhaen',
      traits: 'a'.repeat(150),
      personality: 'b'.repeat(400),
      background_story: 'c'.repeat(400),
      greeting: 'Hai',
      avatar_url: 'javascript:alert(1)',
    };

    // Action & Assert
    expect(() => {
      pipe.transform(body);
    }).toThrow(BadRequestException);
  });

  it('should accept an update character body with a partial payload', () => {
    // Arrange
    const pipe = new ZodValidationPipe(updateCharacterSchema);

    // Action
    const result = pipe.transform({ name: 'Rhaen Baru' }) as unknown as Result;

    // Assert
    expect(result.name).toEqual('Rhaen Baru');
  });

  it('should reject a create chat body with a non uuid character_id', () => {
    // Arrange
    const pipe = new ZodValidationPipe(createChatSchema);

    // Action & Assert
    expect(() => {
      pipe.transform({ character_id: 'not-a-uuid' });
    }).toThrow(BadRequestException);
  });

  it('should reject a message role the client is not allowed to send', () => {
    // Arrange
    const pipe = new ZodValidationPipe(createMessageSchema);

    // Action & Assert
    expect(() => {
      pipe.transform({ role: 'assistant', content: 'halo' });
    }).toThrow(BadRequestException);
  });

  it('should keep the message role and kind undefined when omitted', () => {
    // Arrange
    const pipe = new ZodValidationPipe(createMessageSchema);

    // Action
    const result = pipe.transform({ content: 'halo' }) as unknown as Result;

    // Assert
    expect(result.content).toEqual('halo');
    expect(result.role).toBeUndefined();
    expect(result.kind).toBeUndefined();
  });

  it('should reject an empty reply content', () => {
    // Arrange
    const pipe = new ZodValidationPipe(replyChatSchema);

    // Action & Assert
    expect(() => {
      pipe.transform({ content: '' });
    }).toThrow(BadRequestException);
  });

  it('should reject a reply content longer than 4000 characters', () => {
    // Arrange
    const pipe = new ZodValidationPipe(replyChatSchema);

    // Action & Assert
    expect(() => {
      pipe.transform({ content: 'x'.repeat(4001) });
    }).toThrow(BadRequestException);
  });

  it('should accept an empty image prompt body', () => {
    // Arrange
    const pipe = new ZodValidationPipe(imagePromptSchema);

    // Action
    const result: unknown = pipe.transform({});

    // Assert
    expect(result).toEqual({});
  });
});
