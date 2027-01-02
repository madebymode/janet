package slack

import (
	"testing"

	goslack "github.com/slack-go/slack"
)

func TestCountMessageReactions(t *testing.T) {
	message := goslack.Message{
		Msg: goslack.Msg{
			Reactions: []goslack.ItemReaction{
				{Count: 2},
				{Count: 5},
			},
		},
	}

	if got := countMessageReactions(message); got != 7 {
		t.Fatalf("expected 7 reactions, got %d", got)
	}
}

func TestMessageCacheRoundTrip(t *testing.T) {
	svc := newService(nil, nil, ServiceOptions{}, nil)
	details := &MessageDetails{Text: "hello"}

	svc.setCachedMessageDetails("C1", "123.456", details)
	got, ok := svc.getCachedMessageDetails("C1", "123.456")
	if !ok {
		t.Fatal("expected cached details")
	}
	if got.Text != "hello" {
		t.Fatalf("expected cached text hello, got %q", got.Text)
	}
}

type postLookupClient struct {
	slackClient
	link string
}

func (c postLookupClient) GetPermalink(*goslack.PermalinkParameters) (string, error) {
	return c.link, nil
}

func (c postLookupClient) GetConversationHistory(*goslack.GetConversationHistoryParameters) (*goslack.GetConversationHistoryResponse, error) {
	history := &goslack.GetConversationHistoryResponse{}
	history.Messages = []goslack.Message{{Msg: goslack.Msg{Timestamp: "123.456", Text: "earlier post"}}}
	return history, nil
}

func TestPopularPostLookup(t *testing.T) {
	client := postLookupClient{link: "https://example.slack.com/archives/C1/p123456?thread_ts=123.456"}
	svc := newService(nil, client, ServiceOptions{}, nil)
	root, err := svc.GetMessageDetails("C1", "123.456")
	if err != nil || root.IsReply || root.Text != "earlier post" {
		t.Fatalf("expected thread root, got %+v, %v", root, err)
	}
	reply, err := svc.GetMessageDetails("C1", "124.456")
	if err != nil || !reply.IsReply || reply.Text != "" {
		t.Fatalf("expected reply without root content, got %+v, %v", reply, err)
	}
	if _, err := svc.GetMessageText("C1", "125.456"); err == nil {
		t.Fatal("accepted an earlier message for a missing timestamp")
	}
}
