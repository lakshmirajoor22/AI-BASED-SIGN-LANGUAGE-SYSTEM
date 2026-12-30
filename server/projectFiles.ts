import fs from 'fs';
import path from 'path';

export interface ProjectFileMeta {
  key: string;
  label: string;
  relativePath: string;
  language: 'java' | 'sql' | 'xml' | 'properties' | 'markdown';
  category: 'Database & Docs' | 'Config & Build' | 'Entity & DTO' | 'Repository & Service' | 'Controller & Security' | 'AI Engine' | 'Tests';
}

const JAVA_ROOT = path.resolve(process.cwd(), 'java-backend');

export const PROJECT_FILE_ALLOWLIST: ProjectFileMeta[] = [
  {
    key: 'readme',
    label: 'README.md',
    relativePath: 'README.md',
    language: 'markdown',
    category: 'Database & Docs',
  },
  {
    key: 'database_sql',
    label: 'database.sql',
    relativePath: 'database.sql',
    language: 'sql',
    category: 'Database & Docs',
  },
  {
    key: 'api_docs',
    label: 'API_DOCUMENTATION.md',
    relativePath: 'API_DOCUMENTATION.md',
    language: 'markdown',
    category: 'Database & Docs',
  },
  {
    key: 'test_cases',
    label: 'TEST_CASES.md',
    relativePath: 'TEST_CASES.md',
    language: 'markdown',
    category: 'Tests',
  },
  {
    key: 'pom_xml',
    label: 'pom.xml',
    relativePath: 'pom.xml',
    language: 'xml',
    category: 'Config & Build',
  },
  {
    key: 'application_properties',
    label: 'application.properties',
    relativePath: 'src/main/resources/application.properties',
    language: 'properties',
    category: 'Config & Build',
  },
  {
    key: 'main_app',
    label: 'SignSpeakApplication.java',
    relativePath: 'src/main/java/com/signspeak/SignSpeakApplication.java',
    language: 'java',
    category: 'Config & Build',
  },
  {
    key: 'entity_user',
    label: 'User.java',
    relativePath: 'src/main/java/com/signspeak/entity/User.java',
    language: 'java',
    category: 'Entity & DTO',
  },
  {
    key: 'entity_history',
    label: 'RecognitionHistory.java',
    relativePath: 'src/main/java/com/signspeak/entity/RecognitionHistory.java',
    language: 'java',
    category: 'Entity & DTO',
  },
  {
    key: 'entity_sign',
    label: 'SignDictionary.java',
    relativePath: 'src/main/java/com/signspeak/entity/SignDictionary.java',
    language: 'java',
    category: 'Entity & DTO',
  },
  {
    key: 'entity_sentence',
    label: 'SavedSentence.java',
    relativePath: 'src/main/java/com/signspeak/entity/SavedSentence.java',
    language: 'java',
    category: 'Entity & DTO',
  },
  {
    key: 'dtos',
    label: 'ApiDtos.java',
    relativePath: 'src/main/java/com/signspeak/dto/ApiDtos.java',
    language: 'java',
    category: 'Entity & DTO',
  },
  {
    key: 'repositories',
    label: 'Repositories.java',
    relativePath: 'src/main/java/com/signspeak/repository/Repositories.java',
    language: 'java',
    category: 'Repository & Service',
  },
  {
    key: 'ai_engine_interface',
    label: 'SignRecognitionEngine.java',
    relativePath: 'src/main/java/com/signspeak/service/SignRecognitionEngine.java',
    language: 'java',
    category: 'AI Engine',
  },
  {
    key: 'ai_engine_impl',
    label: 'LandmarkGeometryClassifier.java',
    relativePath: 'src/main/java/com/signspeak/service/LandmarkGeometryClassifier.java',
    language: 'java',
    category: 'AI Engine',
  },
  {
    key: 'service_auth',
    label: 'AuthService.java',
    relativePath: 'src/main/java/com/signspeak/service/AuthService.java',
    language: 'java',
    category: 'Repository & Service',
  },
  {
    key: 'service_recognition',
    label: 'RecognitionService.java',
    relativePath: 'src/main/java/com/signspeak/service/RecognitionService.java',
    language: 'java',
    category: 'Repository & Service',
  },
  {
    key: 'security_config',
    label: 'SecurityConfig.java',
    relativePath: 'src/main/java/com/signspeak/security/SecurityConfig.java',
    language: 'java',
    category: 'Controller & Security',
  },
  {
    key: 'jwt_service',
    label: 'JwtService.java',
    relativePath: 'src/main/java/com/signspeak/security/JwtService.java',
    language: 'java',
    category: 'Controller & Security',
  },
  {
    key: 'controller_auth',
    label: 'AuthController.java',
    relativePath: 'src/main/java/com/signspeak/controller/AuthController.java',
    language: 'java',
    category: 'Controller & Security',
  },
  {
    key: 'controller_recognition',
    label: 'RecognitionController.java',
    relativePath: 'src/main/java/com/signspeak/controller/RecognitionController.java',
    language: 'java',
    category: 'Controller & Security',
  },
  {
    key: 'controller_signs',
    label: 'SignDictionaryController.java',
    relativePath: 'src/main/java/com/signspeak/controller/SignDictionaryController.java',
    language: 'java',
    category: 'Controller & Security',
  },
  {
    key: 'exception_handler',
    label: 'GlobalExceptionHandler.java',
    relativePath: 'src/main/java/com/signspeak/exception/GlobalExceptionHandler.java',
    language: 'java',
    category: 'Controller & Security',
  },
  {
    key: 'junit_test',
    label: 'LandmarkGeometryClassifierTest.java',
    relativePath: 'src/test/java/com/signspeak/LandmarkGeometryClassifierTest.java',
    language: 'java',
    category: 'Tests',
  },
];

export function readAllowlistedProjectFile(key: string): { meta: ProjectFileMeta; content: string } | null {
  const meta = PROJECT_FILE_ALLOWLIST.find((f) => f.key === key);
  if (!meta) return null;

  const resolved = path.resolve(JAVA_ROOT, meta.relativePath);
  if (!resolved.startsWith(JAVA_ROOT + path.sep)) {
    return null;
  }
  if (!fs.existsSync(resolved)) {
    return null;
  }
  const content = fs.readFileSync(resolved, 'utf8');
  return { meta, content };
}
