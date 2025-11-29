import { IsString, IsNotEmpty, IsInt, Min } from 'class-validator';

export class BorrowBookDto {
  @IsString()
  @IsNotEmpty()
  bookId!: string;

  @IsInt()
  @Min(1)
  quantity!: number;
}

