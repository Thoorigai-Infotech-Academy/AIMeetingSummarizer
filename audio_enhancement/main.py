
    # Step 1: Audio Enhancement
    print("\n[1] Enhancing audio...")

    service = AudioEnhancementService()

    enhanced_audio = output_dir / f"{input_audio.stem}_enhanced.wav"

    result = service.preprocess_audio(
        input_path=str(input_audio),
        output_path=str(enhanced_audio),
        apply_denoise=True
    )

    print("Enhancement completed!")
    print(result)

    # Step 2: Load Faster-Whisper
    print(f"\n[2] Loading Faster-Whisper model: {args.model}...")

    model = WhisperModel(
        args.model,
        device="cpu",
        compute_type="int8"
    )

    # Step 3: Transcription
    print("\n[3] Transcribing enhanced audio...")

    segments, info = model.transcribe(
        str(enhanced_audio),
        beam_size=5
    )

    text = " ".join(
        segment.text.strip() for segment in segments
    )

    transcript_path.write_text(text, encoding="utf-8")

    print("\n========== TRANSCRIPTION ==========")
    print(text)
    print("\nDetected language:", info.language)
    print("Saved transcription:", transcript_path)

