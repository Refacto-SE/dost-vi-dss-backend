# Common Tasks & How-To Guides

## Creating a New Feature

### 1. Define DTO (Input Validation)

```typescript
// src/module-name/dto/create-feature.dto.ts
import { IsString, IsNumber, IsUUID } from "class-validator";

export class CreateFeatureDto {
  @IsString()
  title: string;

  @IsNumber()
  value: number;

  @IsUUID()
  project_id: string;
}
```

### 2. Add Service Method

```typescript
// src/module-name/module-name.service.ts
@Injectable()
export class ModuleService {
  constructor(private prisma: PrismaService) {}

  async createFeature(dto: CreateFeatureDto) {
    // Validate prerequisites
    const project = await this.prisma.project.findUnique({
      where: { id: dto.project_id },
    });

    if (!project) {
      throw new NotFoundException(`Project not found`);
    }

    // Create resource
    return await this.prisma.feature.create({
      data: {
        title: dto.title,
        value: dto.value,
        project_id: dto.project_id,
      },
    });
  }
}
```

### 3. Add Controller Route

```typescript
// src/module-name/module-name.controller.ts
@Controller("features")
export class ModuleController {
  constructor(private service: ModuleService) {}

  @Post()
  create(@Body() dto: CreateFeatureDto) {
    return this.service.createFeature(dto);
  }
}
```

### 4. Register in Module

```typescript
// src/module-name/module-name.module.ts
@Module({
  controllers: [ModuleController],
  providers: [ModuleService],
})
export class ModuleModule {}
```

### 5. Add to App Module if New

```typescript
// src/app.module.ts
import { ModuleModule } from "./module-name/module-name.module";

@Module({
  imports: [ModuleModule /* ... */],
})
export class AppModule {}
```

---

## Adding a Database Field

### 1. Update Schema

```prisma
// prisma/schema.prisma
model Project {
  id    String @id @default(uuid()) @db.Uuid
  title String
  score Float         // ← NEW FIELD

  @@map("project")
}
```

### 2. Create Migration

```bash
npm run db:migrate
# Follow prompts to name the migration
# e.g., "add_score_to_project"
```

This:

- Generates SQL in `prisma/migrations/timestamp_migration_name/`
- Applies to local database
- Regenerates `src/generated/prisma/`

### 3. Update DTO (if exposed via API)

```typescript
// src/project-proposal/dto/create-project.dto.ts
export class CreateProjectDto {
  @IsString()
  project_title: string;

  @IsNumber()
  score: number; // ← NEW FIELD
}
```

### 4. Update Service Queries

```typescript
// Update any Prisma queries using this table
const project = await this.prisma.project.findUnique({
  where: { id },
  include: {
    /* add score to select if needed */
  },
});
```

---

## Querying with Relations

### Get Project with All Relations

```typescript
const project = await this.prisma.project.findUnique({
  where: { id: projectId },
  include: {
    proponent: true,
    project_sections: {
      include: {
        section: true,
        training_data: true,
      },
    },
    project_files: true,
    evaluations: {
      include: {
        explanations: true,
        recommendations: true,
      },
    },
  },
});
```

### Selective Retrieval (More Efficient)

```typescript
const project = await this.prisma.project.findUnique({
  where: { id: projectId },
  select: {
    id: true,
    project_title: true,
    overall_success_score: true,
    proponent: {
      select: { name: true, email: true },
    },
  },
});
```

### Pagination with Sorting

```typescript
const projects = await this.prisma.project.findMany({
  take: limit,
  skip: offset,
  orderBy: {
    created_at: "desc", // ← Most recent first
  },
  include: { proponent: true },
});

const total = await this.prisma.project.count();

return {
  data: projects,
  pagination: { total, limit, offset },
};
```

---

## Handling File Uploads

### Validate & Store

```typescript
async uploadFile(
  projectId: string,
  file: Express.Multer.File,
  documentType: DocumentType,
  userId: string
) {
  // Validation (size, mime type)
  const MAX_SIZE = 10 * 1024 * 1024; // 10MB
  if (file.size > MAX_SIZE) {
    throw new BadRequestException('File exceeds 10MB');
  }

  const ALLOWED_TYPES = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
  if (!ALLOWED_TYPES.includes(file.mimetype)) {
    throw new BadRequestException('Only PDF and DOCX allowed');
  }

  // Check duplicate document_type
  const existing = await this.prisma.project_file.findFirst({
    where: {
      project_id: projectId,
      document_type: documentType
    }
  });

  if (existing) {
    throw new ConflictException(`${documentType} already uploaded`);
  }

  // Generate unique filename
  const uniqueName = `${Date.now()}_${file.originalname}`;
  const storagePath = `/uploads/${uniqueName}`;

  // Write to filesystem
  fs.writeFileSync(storagePath, file.buffer);

  // Save metadata to DB
  return await this.prisma.project_file.create({
    data: {
      project_id: projectId,
      uploaded_by_id: userId,
      filename: file.originalname,
      storage_path: storagePath,
      file_type: this.getFileType(file.mimetype),
      document_type: documentType
    }
  });
}
```

### Retrieve File Content (for ML)

```typescript
async getFileContent(fileId: string): Promise<Buffer> {
  const file = await this.prisma.project_file.findUnique({
    where: { id: fileId }
  });

  if (!file) {
    throw new NotFoundException('File not found');
  }

  return fs.readFileSync(file.storage_path);
}
```

---

## Calling the ML Service

### Via MLClientService

```typescript
async evaluateProject() {
  const mlRequest = {
    project_id: projectId,
    proposal_content: base64EncodedProposal,
    tna_content: base64EncodedTNA
  };

  try {
    const response = await this.mlClient.evaluateProject(mlRequest);

    // response contains:
    // - overall_success_score
    // - extracted_proponent
    // - section_evaluations[]

    return response;
  } catch (error) {
    throw new BadRequestException('ML evaluation failed');
  }
}
```

### Parse ML Response

```typescript
const mlResponse = await this.mlClient.evaluateProject(request);

// Extract proponent data
const proponent = mlResponse.extracted_proponent; // { name, email, address, contact_number }

// Extract metadata
const metadata = mlResponse.extracted_metadata; // { project_title, budget, duration_months, sector }

// Section scores
const sections = mlResponse.section_evaluations; // [{ section_id, success_score, factors, action_items }]

// Store extracted data
await this.projectService.updateWithExtractedData(
  projectId,
  proponent,
  metadata,
);

// Create evaluations per section
for (const section of sections) {
  const evaluation = await this.prisma.evaluation.create({
    data: {
      project_section_id: section.section_id,
      model_version_id: activeModelId,
      evaluator_id: evaluatorId,
      success_score: section.success_score,
    },
  });

  // Store reasoning & factors
  await this.prisma.explanation.create({
    data: {
      evaluation_id: evaluation.id,
      reasoning: section.reasoning,
      factors: JSON.stringify(section.factors), // ← stringify JSON
    },
  });

  // Store recommendations
  await this.prisma.recommendation.create({
    data: {
      evaluation_id: evaluation.id,
      summary: section.recommendation_summary,
      action_items: JSON.stringify(section.action_items), // ← stringify JSON
    },
  });
}
```

---

## Adding Tests

### Unit Test Example

```typescript
// src/module-name/module-name.service.spec.ts
import { Test, TestingModule } from "@nestjs/testing";
import { ModuleService } from "./module-name.service";
import { PrismaService } from "../prisma/prisma.service";

describe("ModuleService", () => {
  let service: ModuleService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ModuleService,
        {
          provide: PrismaService,
          useValue: { feature: { findUnique: jest.fn() } },
        },
      ],
    }).compile();

    service = module.get<ModuleService>(ModuleService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it("should fetch a feature", async () => {
    const mockFeature = { id: "test-id", title: "Test" };
    jest.spyOn(prisma.feature, "findUnique").mockResolvedValue(mockFeature);

    const result = await service.getFeature("test-id");

    expect(result).toEqual(mockFeature);
    expect(prisma.feature.findUnique).toHaveBeenCalledWith({
      where: { id: "test-id" },
    });
  });
});
```

### Run Tests

```bash
npm test                    # Unit tests
npm run test:e2e          # End-to-end tests
npm test -- --coverage    # With coverage
```
