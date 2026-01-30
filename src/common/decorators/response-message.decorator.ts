import { SetMetadata } from "@nestjs/common";

export const RESPONSE_MESSAGE_METADATA = "response_message";

/**
 * Decorator to set custom success message for endpoint responses
 * @param message - Custom success message
 * @example
 * \@ResponseMessage('User created successfully')
 * \@Post()
 * create(\@Body() dto: CreateUserDto) {
 *   return this.usersService.create(dto);
 * }
 */
export const ResponseMessage = (message: string) =>
  SetMetadata(RESPONSE_MESSAGE_METADATA, message);
