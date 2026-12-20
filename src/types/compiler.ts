export type TargetLanguageId = 'typescript' | 'python' | 'csharp' | 'rust' | 'cpp';

export interface LanguageTargetDef {
  id: TargetLanguageId;
  shortLabel: string;
  label: string;
  stack: string;
  archLabel: string;
  entryFile: string;
}

export interface GeneratedFile {
  path: string;
  language:
    | 'tsx'
    | 'ts'
    | 'css'
    | 'json'
    | 'python'
    | 'qss'
    | 'txt'
    | 'xml'
    | 'csharp'
    | 'rust'
    | 'slint'
    | 'toml'
    | 'cpp'
    | 'hpp'
    | 'cmake'
    | 'sql'
    | 'env';
  content: string;
}

export interface GeneratedBundle {
  target: LanguageTargetDef;
  files: GeneratedFile[];
  logs: string[];
}
