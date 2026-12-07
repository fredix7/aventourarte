# Roles de AvenTourArte Factory

## Propósito

Esta carpeta contiene las definiciones de roles de AvenTourArte Factory. Una definición documenta responsabilidades, entradas, salidas y permisos; no constituye por sí sola un agente ejecutable.

Se distinguen cinco capas:

| Capa | Responsabilidad |
| --- | --- |
| Reglas oficiales/editoriales | La [memoria documental](../README.md), sus reglas y decisiones establecen la normativa aplicable. |
| Lógica determinista Factory | Los módulos TypeScript existentes ejecutan las comprobaciones y construyen el resultado QA. |
| Definición del rol | Estos documentos delimitan cómo un agente consume y comunica ese resultado. |
| Canal/herramienta de ejecución | Permite invocar Factory con permisos efectivos; no se crea mediante un documento Markdown. |
| Orquestación futura | Coordinará roles y encargos sin sustituir la normativa ni el motor QA. |

## Autoridad

Los agentes obedecen [AGENTS.md](../../../AGENTS.md), leen la [memoria documental](../README.md) y consultan las reglas aplicables bajo `docs/aventourarte/rules/`, enlazadas desde esa memoria. Consultan también la [checklist de QA](../qa/checklist.md).

El [registro de decisiones](../decisions/decision-log.md) es la fuente autoritativa de los estados ACTIVE, SUPERSEDED y PENDING. Los documentos de rol y sus futuros prompts no copian ni redefinen las reglas oficiales. Una decisión PENDING no es una obligación.

Si existe una contradicción entre documentación ACTIVE y código o instrucciones del rol, el agente no decide por su cuenta: sigue AGENTS.md e informa de la contradicción antes de decidir. No altera el resultado Factory para resolverla.

## Roles

- [Coordinator](coordinator.md) — orquesta identidad, alcance y autorización; contrato v1 definido; **DEFINED / NOT YET OPERATIONAL**.
- [Factory QA Reviewer](qa-reviewer.md) — presenta fielmente QA determinista; **DEFINED / NOT YET OPERATIONAL**; **TOOL CHAIN READY**.
- [Researcher](researcher.md) — reúne evidencia externa o aportada por el usuario; ExistingGuideResearchRequest conserva contrato RES-003 y operación RES-004, **OPERATIONAL exclusivamente mediante el perfil controlado `codex exec`**; NewDestinationResearchRequest tiene contrato RES-005 y operación RES-006, **OPERATIONAL exclusivamente mediante el mismo perfil controlado aprobado**.

- [Fixer/Editor](fixer-editor.md) — contrato v1 aprobado mediante EDIT-013 para cambios editoriales autorizados sobre guías existentes; **DEFINED / NOT YET OPERATIONAL**.
- [Guide Creator](guide-creator.md) — contrato v1 aprobado mediante CREATE-001 para una guía nueva y sus artefactos técnicos enumerados; **DEFINED / NOT YET OPERATIONAL**.

El modelo Fixer/Editor produce un FixPlan sin escribir en el repositorio. Un futuro Trusted Fix Executor deberá validar identidad, autorización, scope, precondiciones, candidate y diff antes de aplicar cambios. El contrato no implementa ni aprueba ese executor o su runtime.

Guide Creator produce CreationPlan sin escritura directa; un futuro Trusted Creation Executor validará manifiesto, binding técnico, artefactos y mutaciones exactas antes de una integración atómica. CREATE-001 no aprueba executor, runtime, schema ni tool/MCP.

Las ampliaciones editoriales del paso 173D se consultan en las reglas canónicas y la [matriz QA-003](../qa/checklist.md#active--cobertura-pública-y-responsabilidades). La [política PROC-003](../workflows.md#active--revisión-incremental-y-límite-de-rondas) limita y delimita una futura evaluación semántica, sin implementar Auditor, atribuírsela a Coordinator/Reviewer ni habilitar modelos o ejecutores. Todos los estados de roles y gates existentes permanecen.

El paso 176A añade al Auditor el [contrato y transporte manual offline](../qa/checklist.md#contrato-semántico-y-transporte-manual--paso-176a) para preparar fragmentos y validar respuestas estructuradas. No añade otro agente, operación autónoma ni evaluación de modelo acreditada; QA Reviewer sigue presentando exclusivamente el resultado determinista. No altera los estados anteriores ni las herramientas MCP. La recepción valida identidad, referencias y cobertura declarada; no acredita el juicio editorial de la respuesta.

## Estado operativo

Factory QA Reviewer sigue **DEFINED / NOT YET OPERATIONAL**. Su cadena técnica está implementada y probada de extremo a extremo: canal JSON, launcher controlado y adapter MCP local por stdio. La operación estructurada prevista es `factory_qa_review`, con `guidePath` exacto y `context` explícito, y puede producir resultados QA actuales reales mediante `executeFactoryQa()`.

La tool chain está lista (**TOOL CHAIN READY**); esto describe la infraestructura, no un nuevo estado formal del rol ni una autorización de publicación. La activación del agente autónomo depende de verificar la superficie real de herramientas de la plataforma: todavía no está acreditada la ausencia efectiva de shell, editor/write, git, web/browser, delegación y otras tools incompatibles. Las annotations MCP y el prompt no constituyen enforcement suficiente. La prueba final de aislamiento de sesión permanece pendiente.

Mientras ese aislamiento no esté demostrado, el contrato del Reviewer puede utilizarse como rol lógico de presentación sobre resultados de `factory_qa_review` dentro de una futura orquestación/Coordinator, sin declarar al Reviewer autónomo OPERATIONAL.

Coordinator v1 está definido como [contrato](coordinator.md) de control de flujo, identidad, alcance y autorización. Sigue **DEFINED / NOT YET OPERATIONAL**: todavía carece de sesión, configuración y superficie de herramientas operativa propia. La definición documental no implementa el agente ni ejecuta Researcher o Fixer/Editor.

El adapter MCP local ya expone `factory_guide_catalog` para identidad y `factory_qa_review` como única operación QA. La existencia de estas herramientas no demuestra conexión ni permisos efectivos de una sesión de los roles.

Researcher v1, en su modalidad ExistingGuideResearchRequest basada en guidePath, es **OPERATIONAL mediante el perfil controlado `codex exec`** descrito en su [contrato y runtime aprobado](researcher.md#runtime-profile-operativo-aprobado). Los smoke tests acreditaron búsqueda y apertura web trazable, handoff estructurado y las garantías del threat model aceptado, con la limitación conocida de que `exec` no expone un inventario runtime completo verificable. Es una invocación delimitada del modelo, no cualquier sesión Codex ni un agente persistente separado; no se crea `factory_research` propia. Su output es un paquete de evidencia validado mediante schema y recibido por `--output-last-message`, con estados independientes de QA y sin persistencia automática en guías.

NewDestinationResearchRequest v1, aprobado contractualmente mediante RES-005, recibe DestinationIdentity resuelta sin guidePath ni autorización CREATE y conserva el modelo de evidencia. Es **OPERATIONAL exclusivamente mediante el perfil controlado aprobado**, acreditado por RES-006 tras el smoke específico de handoff/schema, ejecución, web trazable, aislamiento y output estructurado. Comparte el perfil técnico y sus límites; RES-004 conserva la operación para guías existentes y no se reinterpreta como acreditación automática del nuevo modo.

Flujo conceptual para guía existente: Coordinator → identidad exacta → autorización → Researcher cuando haga falta mediante el perfil aprobado → modelo Fixer/Editor → futuro Trusted Fix Executor → FixerResult → Coordinator → QA cuando Coordinator determine que corresponde. Coordinator conserva el manifiesto de modificación, entrega evidencia seleccionada y recibe cambios observados; Researcher no edita ni inicia QA o Fixer automáticamente. Fixer/Editor sigue DEFINED / NOT YET OPERATIONAL. La operación de Researcher no declara Coordinator OPERATIONAL.

CREATE_NEW conserva el flujo de PROC-002: Coordinator resuelve DestinationIdentity/solapamientos y emite CREATE manifest; Researcher new-destination cuando haga falta mediante el perfil aprobado RES-006 → modelo Creator → futuro Trusted Creation Executor → CreationResult → Coordinator → QA. La fase de research de destino nuevo está disponible bajo RES-006; Creator sigue DEFINED / NOT YET OPERATIONAL y su fase dependiente se detiene como CAPABILITY_UNAVAILABLE, sin simular capacidades. Coordinator y Fixer conservan sus estados.
