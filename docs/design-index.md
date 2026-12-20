# ProofShift design index

For implemented functionality, start with the [project state](../STATE.md) and [local replay architecture](../ARCHITECTURE.md#local-refund-replay). The [delivery plan](../PLAN.md) identifies the work needed before qualification. Entries here describe the wider design and research backlog.

This guide maps two planning inputs to the proposed architecture. **A** groups general AI concepts. **P** groups production engineering concepts. These labels identify reference sections. For the P0, P1 and P2 delivery priorities, see the [hackathon scope](../README.md#delivery-priorities).

- **Design** covers mechanisms, risks to handle, design patterns and terms for describing them. Synonyms can point to one mechanism.
- **Experiment** covers alternatives that need a baseline, an evaluation and explicit developer approval before adoption. The entries form a research backlog.
- **Context** covers provider internals, parallel approaches, training methods and separate deployment models outside the proposed first release.

## Production priorities and acceptance evidence

| Supplied priority | Concrete responsibility | Evidence to request in review |
| --- | --- | --- |
| Agentic system design and topology | Omega assigns role-scoped work, Moth reads results | One case traced from plan through verified repair |
| Workflow DAG and state graph | One immutable graph per attempt, guarded transitions between attempts | Rejected candidate, bounded revision and both saved graphs |
| Durable execution and reliability | Lease, checkpoint, reconcile external effects | Process kill transcript and receipt counts |
| Control, execution and data planes | Controller admits, workers execute, evidence records | An untrusted worker cannot publish or change its permissions |
| Agent contracts and policy engine | Versioned schemas and scoped capabilities | Reject a malformed handoff and a disallowed tool |
| Evaluation-driven development | Golden cases and a reference model define success | A known bad patch fails for the intended reason |
| Trajectory evaluation | Check the entire path, including policy and budget | A passing result reached by skipping a check is held |
| LLM observability and AgentOps | Time, failure, cost and token attribution by span | Reconstruct the case after restart and identify the slow stage |
| Context engineering and GraphRAG | Constrain retrieval to authorized, relevant evidence | Distinguish today's pending verdict from yesterday's pass |
| Human-in-the-loop governance | Record the developer merge separately from the review service's signed human decision | A merge alone leaves the operating version pinned. A changed artifact requires fresh review |
| Release identity | Seal the verified merged tree, versioned components and evaluation evidence | A changed tool, evaluator or retrieval index invalidates the decision |
| Evaluation isolation | Separate incident families, cap submissions and compare under equal external limits | Denied holdout access is audited. Reallocation remains measurable |
| Atomic publication | Stage immutable artifacts, then advance the parent and consume the decision at new shift admission | Concurrent retries and a crash after commit recover one receipt |
| Emergency administration | Apply live restrictions over pinned permissions | A paused worker cannot resume affected operations after restart |

## Design choices behind the shortlists

- **C4 architecture model.** The [system view](../ARCHITECTURE.md#1-system-boundaries) identifies people and external systems. The [agent view](../ARCHITECTURE.md#2-agent-topology-and-skill-contracts) names responsibilities. The [workflow view](../ARCHITECTURE.md#3-workflow-and-state) explains runtime order. Use these views together during review.
- **Graph of Thoughts.** A possible experiment would branch into competing hypotheses, join independent evidence, then prune unsupported explanations. Compare it with a single hypothesis and controlled replay. Store hypotheses, citations and verdicts as inspectable artifacts.
- **AI engineering lifecycle and LLMOps.** Register the model, prompt, tool, corpus, evaluator and workflow versions together. Require offline comparison, developer review, controlled activation, monitoring and an explicit rollback decision. See [ADR 001](001-developer-controlled-evolution.md).
- **Frameworks and ecosystems, A16.** Keep Omega responsible for runtime and checkpoints, Tirion for authoring and SonarQube Cloud for code analysis. Evaluate a retrieval framework, vector store, grading framework or trace exporter only when an identified bottleneck merits it. Tool choice follows an acceptance test.
- **Production shortlist, P15.** The table above groups all fifteen priorities. Each one has a proposed observation or failure test.

## Research admission criteria

| Area | Trigger for a trial | Compare against |
| --- | --- | --- |
| Search and planning | Useful failures appear late in bounded campaigns | Fixed breadth-first search, equal budgets, unique confirmed failures and mandatory scenario coverage |
| Retrieval | Paraphrases miss known cases or large indexes miss latency targets | Exact plus lexical lookup, labelled top-five recall, stale hits and p95 latency |
| Prompt and model selection | Expensive calls or repeated malformed outputs | Frozen prompt and model, valid completions per unit cost, correct tool choices and lost cases |
| Agent collaboration | Two plausible hypotheses need adjudication | One investigator, same budget, reproducible explanatory gain |
| Infrastructure | A measured queue, trace, recovery, audit or client interoperability limit | Existing local modules, failure drills and end-to-end timing |
| Multimodal handover | Developers need a voice summary or screenshot evidence | Text-only handover, accessible transcript, correct citations and privacy review |

## Source coverage

The two lists contain 1,294 bullet entries and 1,138 distinct labels by exact spelling. The source tables are discussed above. The counts include overlapping concepts and separate spellings. Use the map to locate a design choice. Several labels can refer to the same feature.

### A1 · AI and learning

Combine model-generated hypotheses with symbolic checks. Keep human feedback in reviewed examples. [Design §4](../ARCHITECTURE.md#4-search-reasoning-and-repair)

**Design** — Artificial Intelligence (AI) · Few-Shot Learning · Zero-Shot Learning · One-Shot Learning · Generative Modeling · Foundation Models · Neuro-Symbolic AI · Explainable AI (XAI) · Symbolic AI

**Experiment** — Active Learning · Evolutionary Algorithms · Bayesian Optimization

**Context** — Machine Learning (ML) · Deep Learning (DL) · Supervised Learning · Unsupervised Learning · Semi-Supervised Learning · Self-Supervised Learning · Reinforcement Learning (RL) · Deep Reinforcement Learning (DRL) · Transfer Learning · Federated Learning · Continual Learning · Online Learning · Meta-Learning · Multi-Task Learning · Curriculum Learning · Contrastive Learning · Representation Learning · Discriminative Modeling · Multimodal Learning · Embodied AI · Causal AI · Probabilistic AI · Swarm Intelligence

### A2 · LLM fundamentals

Pin model identity, generation controls and context limits. Treat training and serving internals as provider choices. [Design §6](../ARCHITECTURE.md#6-context-and-inference)

**Design** — Large Language Model (LLM) · Foundation Model · Instruction-Tuned Model · Chat Model · Instruct Model · Context Window · Tokenization · Temperature

**Experiment** — Small Language Model (SLM) · Embeddings · Top-k Sampling · Top-p Sampling · Test-Time Compute · Reasoning Models · Inference-Time Scaling

**Context** — Base Model · Mixture of Experts (MoE) · Dense Model · Sparse Model · Transformer Architecture · Encoder · Decoder · Encoder-Decoder · Self-Attention · Cross-Attention · Multi-Head Attention · Grouped Query Attention (GQA) · Multi-Query Attention (MQA) · Rotary Positional Embedding (RoPE) · KV Cache · BPE · SentencePiece · WordPiece · Positional Encoding · Logits · Softmax · Repetition Penalty · Beam Search · Speculative Decoding · Continuous Batching · Prefill · Decode · Quantization · Pruning · Distillation · Fine-Tuning · Parameter-Efficient Fine-Tuning (PEFT) · LoRA · QLoRA · RLHF · DPO · PPO · ORPO · GRPO · SFT · Model Alignment · Constitutional AI · Chain-of-Thought (CoT)

### A3 · System design

Use modules, a shared case record, scoped tools and a model gateway. [Design §1](../ARCHITECTURE.md#1-system-boundaries)

**Design** — LLM System Architecture · GenAI Architecture · LLM Application Architecture · Reference Architecture · AI Reference Architecture · AI Systems Design · Generative AI Stack · LLM Stack · AI Application Stack · Inference Architecture · Hybrid AI Architecture · Modular AI Architecture · Composable AI · Event-Driven AI Architecture · Human-in-the-Loop Architecture · Closed-Loop AI Systems · Feedback-Driven Architecture · Retrieval-Augmented Architecture · Agentic Architecture · Multi-Agent Architecture · Hierarchical Agent Architecture · Blackboard Architecture · AI Middleware · AI Gateway · Model Gateway · Inference Gateway

**Experiment** — Model Serving Architecture · Multi-Model Architecture · Model-Context-Protocol Architecture

**Context** — Distributed AI Architecture · Serverless AI · Edge AI Architecture · Cloud-Native AI · Cognitive Architecture · Microservices Architecture

### A4 · Agent design

Specify each role, allowed observations, action, handoff and terminal outcome. [Design §2](../ARCHITECTURE.md#2-agent-topology-and-skill-contracts)

**Design** — Agentic AI · AI Agents · Autonomous Agents · Intelligent Agents · Multi-Agent Systems (MAS) · Agent Framework · Agent Runtime · Agent Orchestration · Agent Coordination · Agent Collaboration · Agent Delegation · Agent Handoff · Agent Routing · Agent Planning · Agent Reflection · Agent Memory · Agent State · Agent Lifecycle · Agent Loop · Agent Topology · Agent Architecture · Agent Specification · Agent Schema · Agent Profile · Agent Contract · Agent Protocol · Agent Registry · Agent Identity · Agent Sandbox · Agent Execution Environment · Agent Supervisor · Agent Evaluator · Agent Planner · Agent Executor · Agent Router · Agent Worker · Planner-Executor Pattern · Generator-Critic Pattern · Reflection Pattern · ReAct Pattern · Plan-and-Execute · Tool-Augmented Agents · Self-Improving Agents · Hierarchical Agents · Collaborative Agents · Role-Based Agents · Stateful Agents · Persistent Agents · Long-Running Agents

**Experiment** — Meta-Agent · Supervisor Agent · Orchestrator Agent · Debate-Based Agents · Stateless Agents

**Context** — Recursive Agents · Swarm Agents

### A5 · Execution graphs

Use a workflow to schedule work, a state machine to guard it and an evidence graph to explain it. [Design §3](../ARCHITECTURE.md#3-workflow-and-state)

**Design** — Directed Acyclic Graph (DAG) · Directed Graph · Computational Graph · Execution Graph · Workflow Graph · Agent Graph · Agentic Workflow Graph · State Graph · State Machine · Finite State Machine (FSM) · Hierarchical State Machine · Control Flow Graph · Data Flow Graph · Dependency Graph · Knowledge Graph · Semantic Graph · Property Graph · Heterogeneous Graph · GraphRAG · Graph-Based Retrieval · Graph Traversal · Graph Orchestration · Node-Based Architecture · Node-Edge Architecture · Cyclic Graph · Event Graph · Task Graph · Planning Graph · Decision Graph · Workflow Engine · Workflow Orchestration · Conditional Routing · Branching · Fan-Out / Fan-In · Parallel Execution · Sequential Execution · Dynamic Routing · State Transition · Checkpointing · Durable Execution · Event Sourcing · Dependency Resolution · Task Scheduling · Pipeline DAG · Data Pipeline · Computational Pipeline

**Experiment** — Saga Pattern

**Context** — Graph Neural Network (GNN) · Behavior Tree · Decision Tree · Temporal Workflow

### A6 · Retrieval

Start with source-linked graph and lexical retrieval. Measure each enhancement against labelled questions. [Design §5](../ARCHITECTURE.md#5-evidence-memory-and-graphrag)

**Design** — Retrieval-Augmented Generation (RAG) · Modular RAG · Agentic RAG · Adaptive RAG · GraphRAG · Multi-Hop RAG · Hierarchical RAG · Contextual RAG · Query-Focused RAG · Conversational RAG · Structured RAG · SQL RAG · Knowledge Graph RAG · Retrieval Pipeline · Ingestion Pipeline · Document Parsing · Chunking · Parent-Child Chunking · BM25 · Sparse Retrieval · Metadata Filtering · Reranking · Query Rewriting · Query Decomposition · Contextual Compression · Contextual Retrieval · Retrieval Precision · Retrieval Recall · Grounded Generation · Context Window Management · Citation Grounding · Knowledge Base

**Experiment** — Naive RAG · Advanced RAG · Corrective RAG (CRAG) · Hybrid RAG · Multi-Vector RAG · Recursive RAG · Semantic Chunking · Recursive Chunking · Overlapping Chunking · Embedding Model · Vector Database · Vector Index · Similarity Search · Cosine Similarity · Dot Product Similarity · Approximate Nearest Neighbor (ANN) · HNSW · IVF · Dense Retrieval · Hybrid Retrieval · Cross-Encoder · Query Expansion · Reciprocal Rank Fusion (RRF) · Vector Store · Semantic Search

**Context** — Self-RAG · Speculative RAG · Multimodal RAG · RAPTOR · HyDE

### A7 · Memory

Separate a case record from reusable procedures. Route promotion through developer review. [Design §5](../ARCHITECTURE.md#5-evidence-memory-and-graphrag)

**Design** — Short-Term Memory · Long-Term Memory · Working Memory · Episodic Memory · Semantic Memory · Procedural Memory · Associative Memory · External Memory · Persistent Memory · Conversational Memory · Graph Memory · Hierarchical Memory · Memory Consolidation · Memory Retrieval · Memory Compression · Memory Reflection · Memory Indexing · Memory Management · Context Engineering · Context Window Optimization · Retrieval Memory · State Persistence

**Experiment** — Vector Memory · Memory Decay · Context Caching

### A8 · Prompt engineering

Use versioned templates with mandatory evidence, examples when approved and validated result schemas. [Design §6](../ARCHITECTURE.md#6-context-and-inference)

**Design** — Prompt Engineering · Context Engineering · System Prompt · Developer Prompt · User Prompt · Prompt Template · Prompt Chaining · Prompt Injection · Prompt Leakage · Prompt Optimization · Dynamic Prompting · Structured Prompting · Few-Shot Prompting · Zero-Shot Prompting · Retrieval-Augmented Prompting · Prompt Routing · Prompt Versioning · Prompt Management · Context Assembly · Context Selection · Context Window Budgeting · Structured Outputs

**Experiment** — Automatic Prompt Engineering · Meta-Prompting · Tree-of-Thoughts · Graph-of-Thoughts · Self-Consistency · Least-to-Most Prompting · Program-Aided Language Models (PAL) · Prompt Caching · Constrained Decoding · JSON Schema Generation · Grammar-Constrained Generation

**Context** — Chain-of-Thought Prompting · Skeleton-of-Thought · Generated Knowledge Prompting

### A9 · Tools

Grant operations by role through a registry. Limit shell execution to approved commands and disposable workspaces. [Design §2](../ARCHITECTURE.md#2-agent-topology-and-skill-contracts)

**Design** — Function Calling · Tool Calling · Tool Use · Tool Routing · Tool Selection · Tool Discovery · Tool Execution · Tool Registry · Tool Schema · Tool Contract · API Orchestration · API Composition · Code Execution · Shell Execution · Database Tools · Search Tools · Structured Function Calling · External Tool Integration · Tool Authentication · Tool Authorization · Sandboxed Tool Execution

**Experiment** — MCP (Model Context Protocol) · MCP Server · MCP Client · MCP Resources · MCP Prompts · MCP Tools · OpenAPI · JSON-RPC

**Context** — Browser Use · Computer Use · A2A (Agent2Agent Protocol) · Agent Communication Protocol (ACP)

### A10 · Evaluation

Verify business effects, path correctness, evidence quality and operating cost independently. [Design §8](../ARCHITECTURE.md#8-evaluation-and-observability)

**Design** — LLM Evaluation · Model Evaluation · Agent Evaluation · RAG Evaluation · Retrieval Evaluation · End-to-End Evaluation · Component-Level Evaluation · Benchmarking · Human Evaluation · Automated Evaluation · Pairwise Evaluation · Rubric-Based Evaluation · Evaluation Harness · Evaluation Framework · Evaluation Pipeline · Evaluation Dataset · Golden Dataset · Test Set · Regression Testing · Adversarial Testing · Red Teaming · Unit Evaluation · Integration Evaluation · Trajectory Evaluation · Trace Evaluation · Execution Evaluation · Task Completion Rate · Goal Accuracy · Faithfulness · Answer Relevance · Context Precision · Context Recall · Answer Correctness · Groundedness · Hallucination Rate · Robustness · Reliability · Consistency · Latency · Throughput · Token Consumption · Cost Per Task · Success Rate · Tool Call Accuracy · Tool Selection Accuracy · Planning Accuracy · Agent Trajectory · Execution Trace · Observability · Telemetry · Logging · Metrics · Tracing · Span · Trace ID · Root-Cause Analysis · Feedback Loop · Continuous Evaluation · Online Evaluation · Offline Evaluation · Synthetic Data Generation · Evaluation-Driven Development · Test-Driven AI Development

**Experiment** — LLM-as-a-Judge · Model Grading · Distributed Tracing

**Context** — Toxicity · Bias Evaluation

### A11 · Operations

Track released dependencies and detect regressions. Model changes require the release process. [Design §6](../ARCHITECTURE.md#6-context-and-inference)

**Design** — LLMOps · GenAIOps · ModelOps · PromptOps · AgentOps · DataOps · DevOps · Model Lifecycle Management · Model Registry · Model Versioning · Model Monitoring · Model Drift · Data Drift · Shadow Deployment · Continuous Evaluation · Continuous Integration · CI/CD for AI · Model Rollback · Rate Limiting · Caching

**Experiment** — Model Serving · Model Deployment · Concept Drift · Canary Deployment · Blue-Green Deployment · A/B Testing · Inference Optimization · Batch Inference · Real-Time Inference · Streaming Inference · Model Quantization

**Context** — MLOps · AIOps · Continuous Training · Continuous Deployment · GPU Scheduling · Tensor Parallelism · Pipeline Parallelism · Distributed Inference · Autoscaling · Load Balancing · Semantic Caching

### A12 · Governance

Validate inputs and results, isolate tool execution and test adversarial inputs. [Design §9](../ARCHITECTURE.md#9-developer-controlled-evolution)

**Design** — AI Safety · Responsible AI · Trustworthy AI · AI Governance · AI Risk Management · Guardrails · Input Guardrails · Output Guardrails · Runtime Guardrails · Content Filtering · Policy Enforcement · Prompt Injection Defense · Data Exfiltration Prevention · Tool Permissioning · Least Privilege · Sandboxing · Isolation · Human Approval · Human-in-the-Loop · Human-on-the-Loop · Auditability · Explainability · Provenance · Data Lineage · Model Transparency · PII Redaction · Secrets Management · Supply Chain Security · AI Red Teaming · Adversarial Robustness · Retrieval Poisoning · Data Poisoning

**Experiment** — Jailbreak Detection

**Context** — AI Alignment · Constitutional Constraints · Model Theft · Model Extraction · Training Data Leakage

### A13 · Multimodal systems

A future voice or screenshot interface would need the same grounding and authorization rules. [Design §10](../ARCHITECTURE.md#10-moth-and-the-morning-experience)

**Experiment** — Speech-to-Text (STT) · Text-to-Speech (TTS) · Automatic Speech Recognition (ASR) · Optical Character Recognition (OCR)

**Context** — Multimodal LLM (MLLM) · Vision-Language Model (VLM) · Vision-Language-Action Model (VLA) · Audio-Language Model · Image Embeddings · Audio Embeddings · Video Understanding · Visual Question Answering (VQA) · Image Captioning · Video Captioning · Cross-Modal Retrieval · Multimodal Retrieval · Late Fusion · Early Fusion · Intermediate Fusion · Sensor Fusion · Spatial Reasoning · Visual Grounding · Audio Reasoning · Real-Time Multimodal Inference

### A14 · Reasoning

Test competing explanations with causal interventions on a simulator. [Design §4](../ARCHITECTURE.md#4-search-reasoning-and-repair)

**Design** — Working Memory Model · Symbolic Reasoning · Neural Reasoning · Neuro-Symbolic Reasoning · Causal Reasoning · Deductive Reasoning · Inductive Reasoning · Abductive Reasoning · Analogical Reasoning · Temporal Reasoning · Mathematical Reasoning · Program Synthesis · Automated Planning · Hierarchical Planning · Task Decomposition · Goal Decomposition · Constraint Satisfaction · Search-Based Planning · Self-Reflection · Self-Correction · Multi-Step Reasoning

**Experiment** — Monte Carlo Tree Search (MCTS) · Tree of Thoughts · Graph of Thoughts · Deliberative Reasoning

**Context** — Cognitive Architecture · SOAR · ACT-R · Global Workspace Theory · Dual-Process Theory · Spatial Reasoning · Reasoning Trace · Metacognition · Test-Time Adaptation

### A15 · Data engineering

Normalize events, recover relationships by stable IDs and preserve source lineage. [Design §5](../ARCHITECTURE.md#5-evidence-memory-and-graphrag)

**Design** — Data Engineering · Data Ingestion · Data Normalization · Data Cleaning · Data Transformation · Data Validation · Data Annotation · Data Labeling · Data Curation · Data Augmentation · Data Versioning · Knowledge Base Construction · Entity Resolution · Entity Extraction · Relation Extraction · Ontology · Taxonomy · Knowledge Representation · Knowledge Graph Construction · Metadata Management · Schema Registry · Data Contracts · Data Lineage · Synthetic Data

**Experiment** — Feature Engineering · Active Annotation

**Context** — Feature Store · Data Lake · Data Warehouse · Lakehouse · Weak Supervision

### A17 · Specialized architecture

Treat the campaign definition as a constrained language compiled to a validated execution plan. [Design §3](../ARCHITECTURE.md#3-workflow-and-state)

**Design** — Agentic Workflow · Agentic System Design · Agentic System Topology · Agentic Process Automation · Agentic Design Patterns · Agentic Engineering · Agentic Runtime · Agentic Loop · Agentic Control Plane · Agentic Execution Plane · Agent Network · Agentic Workflow Compiler · Agentic Workflow DSL · Agent Blueprint · Agent Manifest · Agent Contract · Agent Specification Language · Agent Interoperability · Agent Observability · Agent Reliability Engineering · Agentic Evaluation · Agent Trajectory Optimization · Reasoning Graph · State Transition Graph · Workflow Topology · Execution Topology · Orchestration Topology · Dependency Topology · Knowledge Topology · Semantic Topology · Control Plane · Data Plane · Planning Plane · Feedback Architecture · Closed-Loop Orchestration · Autonomous Workflow · Durable Agent Execution · Long-Horizon Task Execution · Self-Healing Workflows · Adaptive Workflow Orchestration · Declarative Workflow · Imperative Workflow · Workflow-as-Code · AI-Native Software Architecture · AI Engineering · Context Graph · Semantic Layer · Ontology-Driven AI · Domain-Specific Language (DSL) · Intermediate Representation (IR) · Typed Agent Interfaces · Structured Agent Protocols

**Experiment** — Graph-of-Thoughts · Tree-of-Thoughts

**Context** — Agent Mesh · Agent Fabric · Agent Swarm · Cognitive Graph

### P1 · Reference architecture

Check process boundaries and enforce architectural rules when admitting a plan. [Design §1](../ARCHITECTURE.md#1-system-boundaries)

**Design** — LLM Application Architecture · GenAI Reference Architecture · Production AI Architecture · LLM System Design · AI-Native Architecture · Agentic System Architecture · Multi-Agent System Architecture · Composable AI Architecture · Modular LLM Architecture · Event-Driven Agent Architecture · Stateful AI Architecture · Stateless Inference Architecture · Model-Agnostic Architecture · Model Gateway Architecture · AI Control Plane · AI Data Plane · AI Execution Plane · AI Orchestration Layer · AI Abstraction Layer · Model Abstraction Layer · Inference Middleware · AI Gateway · LLM Gateway · AI Backend-for-Frontend (AI BFF) · Architecture Decision Records (ADR) · Architecture Fitness Functions

**Experiment** — Hybrid Inference Architecture · Multi-Model Serving Architecture · Reference Implementation

**Context** — Distributed Agent Architecture · Microservices-Based AI Architecture · Serverless LLM Architecture · AI Service Mesh · Agent Mesh · Agent Fabric

### P2 · Agent orchestration

A supervisor routes jobs through shared records and explicit messages. [Design §2](../ARCHITECTURE.md#2-agent-topology-and-skill-contracts)

**Design** — Agentic Workflow Architecture · Agentic System Design · Agent Topology · Agent Orchestration · Agent Coordination · Agent Communication · Agent Delegation · Agent Handoff · Agent Routing · Agent Lifecycle Management · Agent Runtime Architecture · Agent Execution Model · Agent Control Flow · Agent State Management · Agent State Machine · Agent Workflow Graph · Agent Execution Graph · Agent Dependency Graph · Agent Task Graph · Agent Hierarchy · Agent Supervisor Architecture · Hierarchical Agent Orchestration · Centralized Agent Orchestration · Dynamic Agent Orchestration · Adaptive Agent Orchestration · Multi-Agent Collaboration · Multi-Agent Planning · Planner-Executor Architecture · Supervisor-Worker Architecture · Orchestrator-Worker Pattern · Router-Worker Pattern · Generator-Critic Architecture · Reflection-Execution Loop · Plan-Execute-Verify Loop · ReAct Architecture · Blackboard Architecture · Event-Driven Agent Coordination · Shared-State Orchestration · Message-Passing Architecture · Agent Registry · Agent Discovery · Agent Capability Registry · Agent Contracts · Agent Specifications · Agent Manifests · Agent Protocols · Agent Interoperability · Agent Composition

**Experiment** — Multi-Agent Negotiation · Multi-Agent Debate · Multi-Agent Consensus

**Context** — Decentralized Agent Orchestration · Agent Swarm Architecture · Agent-as-a-Service

### P3 · Workflow semantics

Persist a compiled graph, finite transitions and per-operation receipts. [Design §3](../ARCHITECTURE.md#3-workflow-and-state)

**Design** — Directed Acyclic Graph (DAG) · Stateful Graph Execution · Graph-Based Orchestration · Graph-Based Agent Architecture · Computational Graph · Execution Graph · Control Flow Graph · Data Flow Graph · Workflow Topology · Execution Topology · Agent Topology · State Transition Graph · Finite State Machine (FSM) · Hierarchical State Machine · Task Graphs · Dependency Graphs · Conditional Edges · Dynamic Edge Routing · Cyclic Workflows · Branch-and-Merge Execution · Fan-Out / Fan-In · Parallel DAG Execution · Sequential Workflow Execution · Nested Workflows · Subgraph Composition · Graph Compilation · Graph Serialization · Graph Checkpointing · Graph Persistence · Graph Replay · Deterministic Workflow Execution · Durable Workflow Execution · Workflow-as-Code · Workflow DSL · Declarative Workflow · Imperative Workflow · Event-Driven Workflow · Long-Running Workflow · Workflow Recovery · Workflow Resumption · Workflow Versioning · Workflow Idempotency

**Context** — Petri Nets · Behavior Trees · Temporal Workflow · LangGraph · Temporal · Prefect · Dagster · Apache Airflow · Dify Workflow · Haystack Pipelines · AWS Step Functions · Azure Durable Functions

### P4 · Production RAG

Use staged retrieval, version-aware filtering and evidence checks before generation. [Design §5](../ARCHITECTURE.md#5-evidence-memory-and-graphrag)

**Design** — Production RAG · Modular RAG · Agentic RAG · Adaptive RAG · GraphRAG · Hierarchical RAG · Multi-Hop RAG · Conversational RAG · Structured RAG · Contextual RAG · Real-Time RAG · Knowledge-Graph RAG · Query-Aware Retrieval · Query Decomposition · Query Rewriting · Query Routing · Retrieval Routing · Contextual Retrieval · Parent-Document Retrieval · Sentence-Window Retrieval · Hierarchical Chunking · Document-Level Retrieval · Entity-Centric Retrieval · Metadata-Aware Retrieval · Multi-Stage Retrieval · Retrieval Cascades · Retrieval Augmentation · Contextual Compression · Contextual Grounding · Knowledge Graph Construction · Knowledge Graph Enrichment · Incremental Indexing · Index Lifecycle Management · Retrieval Cache · Query Cache · Retrieval Freshness · Retrieval Consistency · Retrieval Evaluation

**Experiment** — Corrective RAG (CRAG) · Hybrid RAG · Recursive RAG · Multi-Query RAG · Multi-Vector RAG · Streaming RAG · Query Expansion · Retrieval Fusion · Reciprocal Rank Fusion (RRF) · Cross-Encoder Reranking · Late Interaction Retrieval · Late Chunking · Recursive Retrieval · Semantic Chunking · Streaming Indexing · Vector Index Optimization · Hybrid Search · Sparse-Dense Retrieval

**Context** — Self-RAG · Multimodal RAG · Federated RAG · Distributed RAG · Semantic Cache

### P5 · Quality engineering

Compare outcomes and trajectories using locked cases and labelled relevance judgments. [Design §8](../ARCHITECTURE.md#8-evaluation-and-observability)

**Design** — Evaluation-Driven Development (EDD) · Eval-Driven Engineering · LLM Evaluation Framework · Agent Evaluation Framework · RAG Evaluation Framework · Evaluation Harness · Evaluation Pipeline · Evaluation Suite · Evaluation Dataset · Golden Dataset · Golden Test Cases · Synthetic Evaluation Data · Benchmark Harness · Continuous Evaluation · Online Evaluation · Offline Evaluation · Pre-Deployment Evaluation · Post-Deployment Evaluation · Regression Evaluation · Component-Level Evaluation · End-to-End Evaluation · Trajectory Evaluation · Trace-Based Evaluation · Execution-Based Evaluation · Outcome-Based Evaluation · Process-Based Evaluation · Rubric-Based Evaluation · Pairwise Evaluation · Human Preference Evaluation · Adversarial Evaluation · Counterfactual Evaluation · Metamorphic Testing · Property-Based Testing · Deterministic Evaluation · Non-Deterministic Evaluation · Statistical Evaluation · Evaluation Coverage · Evaluation Drift · Benchmark Contamination · Evaluation Leakage · Task Success Rate · Goal Completion Rate · Tool-Call Accuracy · Tool Selection Accuracy · Planning Accuracy · Retrieval Precision · Retrieval Recall · Context Precision · Context Recall · Faithfulness · Answer Relevance · Groundedness · Hallucination Rate · Instruction Following · Format Compliance · Cost-Quality Tradeoff

**Experiment** — LLM-as-a-Judge · Judge Calibration · Judge Reliability · Confidence Intervals · Inter-Rater Agreement

### P6 · Reliability

Tolerate repeated delivery, fence expired leases and reconcile ambiguous remote outcomes. [Design §7](../ARCHITECTURE.md#7-reliability-and-publication)

**Design** — Durable Execution · Fault-Tolerant Agent Execution · Crash Recovery · Checkpointing · State Persistence · Execution Replay · Workflow Resumption · At-Least-Once Processing · Idempotent Tool Execution · Idempotency Keys · Retry Policies · Exponential Backoff · Circuit Breaker Pattern · Bulkhead Pattern · Timeout Management · Dead Letter Queue · Event Sourcing · Write-Ahead Logging · Transactional Outbox · Optimistic Concurrency Control · Lease-Based Execution · Heartbeats · Task Leasing · Task Recovery · Failure Injection · Chaos Engineering · Graceful Degradation · Fallback Routing · Retry Budget · Execution Guarantees · Long-Horizon Task Reliability · Human Approval Gates · Human Escalation · Recovery Points · Durable State Machines

**Experiment** — Compensation Logic · Saga Pattern · Model Failover

**Context** — Exactly-Once Processing · At-Most-Once Processing · Distributed Transactions · Pessimistic Locking · Distributed Locking

### P7 · Inference

Measure the model route and cost before investing in serving infrastructure. [Design §6](../ARCHITECTURE.md#6-context-and-inference)

**Design** — Model Router · Cost-Aware Routing · Latency-Aware Routing · Throughput Optimization · Time-to-First-Token (TTFT) · Time-Per-Output-Token (TPOT) · Tokens Per Second · Tail Latency · Inference Cost Optimization

**Experiment** — LLM Serving · Model Serving · Inference Serving · Inference Runtime · Inference Engine · Model Cascade · Model Fallback · Dynamic Model Routing · Semantic Model Routing · Load-Aware Routing · Static Batching · Prefix Caching · Prompt Caching · Quantization-Aware Serving · Weight Quantization · Streaming Generation · Token-Level Streaming

**Context** — Continuous Batching · Dynamic Batching · PagedAttention · KV Cache Management · Speculative Decoding · Medusa Decoding · FlashAttention · FlashInfer · Tensor Parallelism · Pipeline Parallelism · Expert Parallelism · Data Parallelism · Disaggregated Prefill and Decode · Prefill Optimization · Decode Optimization · KV Cache Quantization · GPU Memory Management · GPU Scheduling · Multi-GPU Inference · Distributed Inference · Inference Autoscaling

### P8 · Observability

Connect model, retrieval, tool, recovery and publication activity through stable IDs. [Design §8](../ARCHITECTURE.md#8-evaluation-and-observability)

**Design** — LLM Observability · Agent Observability · AI Observability · Execution Tracing · Agent Trace · Trace Span · Trace Context · Trace Propagation · Prompt Tracing · Tool-Call Tracing · Retrieval Tracing · Execution Timeline · Model Telemetry · Agent Telemetry · Structured Logging · Metrics Instrumentation · Trace Sampling · Span Attributes · Correlation IDs · Request IDs · Session IDs · Trace Visualization · Cost Attribution · Token Attribution · Latency Attribution · Failure Attribution · Root Cause Analysis · Production Feedback Loops · Runtime Monitoring · Drift Monitoring · Anomaly Detection · SLO Monitoring

**Experiment** — Distributed Tracing · Token-Level Telemetry · OpenTelemetry

**Context** — Reasoning Trace · SLA Monitoring

### P9 · Context infrastructure

Compile role-specific context and reject unsupported results. [Design §6](../ARCHITECTURE.md#6-context-and-inference)

**Design** — Context Engineering · Context Management · Context Assembly · Context Compilation · Context Graph · Context Window Optimization · Context Budgeting · Context Compression · Context Pruning · Context Selection · Context Prioritization · Contextual State · Dynamic Context Injection · Context Propagation · Context Isolation · Context Versioning · Context Provenance · Contextual Memory · Prompt Compilation · Prompt Versioning · Prompt Registry · Prompt Templates · Prompt Routing · Prompt Optimization · Prompt Chaining · Prompt Evaluation · Structured Prompt Contracts · Declarative Prompt Programming · Structured Outputs

**Experiment** — Prompt Caching · Prompt DSL · DSPy · Automatic Prompt Optimization · Constrained Generation · Grammar-Constrained Decoding

### P10 · Security and governance

Enforce developer control independently of model outputs. [Design §9](../ARCHITECTURE.md#9-developer-controlled-evolution)

**Design** — AI Security · LLM Security · Agent Security · AI Governance · AI Risk Management · Runtime Policy Enforcement · Policy Engine · Policy-Based Routing · Guardrail Architecture · Input Validation · Output Validation · Tool Authorization · Capability-Based Security · Permission Scoping · Least-Privilege Execution · Sandboxed Execution · Execution Isolation · Secret Isolation · Prompt Injection Defense · Indirect Prompt Injection · Tool Injection · Retrieval Poisoning · Data Exfiltration Prevention · PII Detection · PII Redaction · Data Loss Prevention (DLP) · Audit Trails · Model Provenance · Data Provenance · Supply Chain Security · AI Red Teaming · Adversarial Testing · Policy-as-Code · Human-in-the-Loop Governance · Approval Workflows · Trust Boundaries

**Experiment** — Immutable Audit Logs

**Context** — Tenant Isolation · Multi-Tenant AI Architecture

### P11 · Knowledge infrastructure

Build queryable projections from validated events and reconcile versioned indexes. [Design §5](../ARCHITECTURE.md#5-evidence-memory-and-graphrag)

**Design** — AI Data Pipeline · Data Ingestion Architecture · Streaming Ingestion · Batch Ingestion · Incremental Ingestion · Data Contracts · Schema Registry · Schema Evolution · Data Lineage · Data Provenance · Data Quality Gates · Data Observability · Metadata Management · Knowledge Base · Knowledge Graph · Ontology · Semantic Layer · Entity Resolution · Entity Linking · Relation Extraction · Graph Construction · Graph Enrichment · Graph Traversal · Graph Indexing · Temporal Knowledge Graph · Data Versioning · Dataset Versioning · Index Versioning · Blue-Green Indexing · Index Migration · Backfilling · Data Reconciliation · Knowledge Freshness

**Experiment** — Vector Database · Vector Index · Graph Database · Embedding Versioning

**Context** — CDC (Change Data Capture) · Feature Store

### P12 · Platform engineering

Keep registry, experiment and release records together with a resource ledger. [Design §9](../ARCHITECTURE.md#9-developer-controlled-evolution)

**Design** — AI Platform Engineering · AI Infrastructure Engineering · LLM Platform Engineering · Model Registry · Model Catalog · Prompt Registry · Agent Registry · Tool Registry · Dataset Registry · Evaluation Registry · Experiment Tracking · Artifact Management · Model Lineage · Model Governance · Workload Scheduling · Inference Cost Allocation · Usage Metering · Rate Limiting · Quota Management · Secrets Management · Configuration Management · Evaluation Gates · Quality Gates · Deployment Gates · Shadow Traffic

**Experiment** — Infrastructure as Code (IaC) · GitOps · Continuous Delivery for LLMs · Model CI/CD · Canary Releases

**Context** — Internal Developer Platform (IDP) · AI Developer Platform · AI Platform as a Service · Feature Store · Multi-Tenant Model Serving · GPU Resource Orchestration · Tenant-Level Isolation · Continuous Delivery for ML · A/B Model Deployment

### P13 · Interoperability

Start with typed local handoffs. Require a concrete consumer before adding a remote protocol. [Design §2](../ARCHITECTURE.md#2-agent-topology-and-skill-contracts)

**Design** — Agent-to-Tool Protocol · Capability Discovery · Tool Discovery · Resource Discovery · Agent Identity · Agent Authentication · Agent Authorization · Agent Delegation Protocol · Cross-Agent Context Sharing · Inter-Agent Messaging · Structured Agent Handoffs · Typed Tool Interfaces

**Experiment** — Model Context Protocol (MCP) · OpenAI-compatible APIs · OpenAPI Tool Schemas · JSON-RPC · AsyncAPI · Agent Cards · Protocol Negotiation

**Context** — Agent2Agent (A2A) · Agent Communication Protocol (ACP) · Agent Network Protocol · Remote Agent Execution · Agent Federation

### P14 · Advanced engineering

Use bounded search and verifier feedback. Compare candidate strategies without empowering them to activate. [Design §4](../ARCHITECTURE.md#4-search-reasoning-and-repair)

**Design** — Adaptive Computation · Dynamic Compute Allocation · Self-Improving Systems · Programmatic Reasoning · Program-Aided Reasoning · Neuro-Symbolic Systems · Tool-Augmented Reasoning · Search-Augmented Reasoning · Verifier-Guided Generation · Reflection-Based Reasoning · Planning and Search · Constraint-Based Planning · Automated Task Decomposition · Adaptive Retrieval · Dynamic Context Selection · Knowledge Compilation · Retrieval Compilation · Workflow Compiler · AI Intermediate Representation

**Experiment** — Test-Time Compute Scaling · Inference-Time Scaling · Cascaded Inference · Graph-of-Thoughts · Tree-of-Thoughts · Monte Carlo Tree Search · Self-Consistency · Hierarchical Task Networks · Predictive Prefetching · Speculative Execution · Agent Compiler

**Context** — Mixture-of-Agents · Model Composition · Model Ensembling · Model Distillation · Recursive Language Models · Process Reward Models · Outcome Reward Models · Reward Modeling · Test-Time Training · Semantic Caching
