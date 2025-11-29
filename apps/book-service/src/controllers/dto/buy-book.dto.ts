import { IsString, IsNotEmpty, IsInt, Min } from 'class-validator';

export class BuyBookDto {
  @IsString()
  @IsNotEmpty()
  bookId!: string;

  @IsInt()
  @Min(1)
  quantity!: number;
}

